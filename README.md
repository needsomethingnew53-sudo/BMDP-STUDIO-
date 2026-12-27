# Paid Access Engine

A provider-neutral entitlement engine for Beatrice, BMDP, T.E.O., and future products.

## Status
Foundation scaffold. This project evaluates access from a trusted entitlement record. It does not yet authenticate users, process payments, or grant production access.

## Requirements
- Node.js 20+
- npm

## Run locally
```bash
npm install
npm test
npm run typecheck
```

## Safety boundaries
- This package evaluates entitlements; it does not establish a user's identity.
- Never accept an entitlement record supplied directly by an untrusted browser or mobile client.
- A future API must verify identity tokens server-side before looking up entitlements.
- A future Stripe integration must verify webhook signatures and update server-side records only.
- Never commit API keys or secrets.
- Deny access when identity or entitlement verification fails.

## Next milestones
1. Connect a trusted identity provider.
2. Add persistent entitlement storage.
3. Add signed Stripe webhook handling and subscription lifecycle updates.
4. Add authenticated access-check API endpoints.
5. Add integration tests and deployment configuration.
