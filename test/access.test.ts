import test from "node:test";
import assert from "node:assert/strict";
import { evaluateAccess, type Entitlement } from "../src/access.js";

const now = new Date("2026-12-27T12:00:00.000Z");
const active: Entitlement = {
  plan: "pro",
  status: "active",
  features: ["beatrice.command_center", "bmdp.studio"],
  expiresAt: null
};

test("grants an included feature on an active plan", () => {
  const result = evaluateAccess({
    userId: "user_123",
    feature: "beatrice.command_center",
    entitlement: active,
    now
  });
  assert.equal(result.allowed, true);
  assert.equal(result.reason, "granted");
});

test("denies a feature not included in the plan", () => {
  const result = evaluateAccess({
    userId: "user_123",
    feature: "teo.premium_chat",
    entitlement: active,
    now
  });
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "feature_not_included");
});

test("fails closed when no entitlement exists", () => {
  const result = evaluateAccess({
    userId: "user_123",
    feature: "bmdp.studio",
    entitlement: null,
    now
  });
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "missing_entitlement");
});

test("denies an expired entitlement", () => {
  const result = evaluateAccess({
    userId: "user_123",
    feature: "bmdp.studio",
    entitlement: { ...active, expiresAt: "2026-12-26T12:00:00.000Z" },
    now
  });
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "entitlement_expired");
});

test("allows past-due access only within an explicit grace period", () => {
  const result = evaluateAccess({
    userId: "user_123",
    feature: "bmdp.studio",
    entitlement: {
      ...active,
      status: "past_due",
      expiresAt: "2026-12-26T12:00:00.000Z",
      graceUntil: "2026-12-30T12:00:00.000Z"
    },
    now
  });
  assert.equal(result.allowed, true);
  assert.equal(result.reason, "grace_period");
});

test("denies canceled subscriptions", () => {
  const result = evaluateAccess({
    userId: "user_123",
    feature: "bmdp.studio",
    entitlement: { ...active, status: "canceled" },
    now
  });
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "subscription_inactive");
});

test("denies an empty expiry timestamp", () => {
  const result = evaluateAccess({
    userId: "user_123",
    feature: "bmdp.studio",
    entitlement: { ...active, expiresAt: "" },
    now
  });
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "entitlement_expired");
});

test("denies past-due access at the grace-period boundary", () => {
  const result = evaluateAccess({
    userId: "user_123",
    feature: "bmdp.studio",
    entitlement: {
      ...active,
      status: "past_due",
      expiresAt: null,
      graceUntil: "2026-12-27T12:00:00.000Z"
    },
    now
  });
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "subscription_inactive");
});
