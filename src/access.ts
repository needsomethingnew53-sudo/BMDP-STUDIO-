export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled"
  | "incomplete"
  | "unpaid";

export interface Entitlement {
  plan: string;
  status: SubscriptionStatus;
  features: string[];
  /** ISO-8601 timestamp, or null for no scheduled expiry. */
  expiresAt: string | null;
  /** Optional ISO-8601 end of a configured grace period. */
  graceUntil?: string | null;
}

export interface AccessRequest {
  userId: string;
  feature: string;
  entitlement: Entitlement | null;
  /** Injectable clock makes the decision deterministic in tests. */
  now?: Date;
}

export interface AccessDecision {
  allowed: boolean;
  userId: string;
  feature: string;
  reason:
    | "missing_entitlement"
    | "subscription_inactive"
    | "feature_not_included"
    | "entitlement_expired"
    | "grace_period"
    | "granted";
  plan: string | null;
}

/**
 * Evaluates a trusted, server-loaded entitlement record.
 * This function does not authenticate userId and must never be given
 * entitlement data directly from an untrusted client.
 */
export function evaluateAccess(request: AccessRequest): AccessDecision {
  const { userId, feature, entitlement } = request;
  const now = request.now ?? new Date();

  const deny = (reason: AccessDecision["reason"]): AccessDecision => ({
    allowed: false,
    userId,
    feature,
    reason,
    plan: entitlement?.plan ?? null
  });

  if (!entitlement) return deny("missing_entitlement");

  if (!Number.isFinite(now.getTime())) {
    return deny("subscription_inactive");
  }

  const eligibleStatus =
    entitlement.status === "active" || entitlement.status === "trialing";

  if (!eligibleStatus && entitlement.status !== "past_due") {
    return deny("subscription_inactive");
  }

  if (!entitlement.features.includes(feature)) {
    return deny("feature_not_included");
  }

  if (entitlement.expiresAt !== null) {
    const expiry = Date.parse(entitlement.expiresAt);
    if (!Number.isFinite(expiry)) return deny("entitlement_expired");

    if (now.getTime() >= expiry) {
      const grace = entitlement.graceUntil
        ? Date.parse(entitlement.graceUntil)
        : Number.NaN;

      if (
        entitlement.status === "past_due" &&
        Number.isFinite(grace) &&
        now.getTime() < grace
      ) {
        return {
          allowed: true,
          userId,
          feature,
          reason: "grace_period",
          plan: entitlement.plan
        };
      }

      return deny("entitlement_expired");
    }
  }

  if (entitlement.status === "past_due") {
    const grace = entitlement.graceUntil
      ? Date.parse(entitlement.graceUntil)
      : Number.NaN;

    if (!Number.isFinite(grace) || now.getTime() >= grace) {
      return deny("subscription_inactive");
    }

    return {
      allowed: true,
      userId,
      feature,
      reason: "grace_period",
      plan: entitlement.plan
    };
  }

  return {
    allowed: true,
    userId,
    feature,
    reason: "granted",
    plan: entitlement.plan
  };
}
