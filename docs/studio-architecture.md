# Qiuli Si Studio · 司秋利工作室

The Master Artwork Registry owns work identities. Registration is private. Internal CMS manages drafts, photo review and publication. Provenire holds rights and evidence linked to the same work IDs. Never infer identity from size. Keep source media, recordings, evidence and certificates private. Artist statements require artist confirmation and administrator review.

## Access

An email link verifies the account. A password can be set after verification. UI language is a device preference, independent of the stored artwork fields. Only the original owner reviews applications and manages grants. Staff invitations remain available. An application records a requested role, organization, project, purpose, evidence URL, decision and reviewer. Confirm evidence independently. Never infer authority from a project name, email domain or sign-up metadata.

- Collector registration needs no approval or owner alert. It conveys no private viewing rights.
- Partner approval records project affiliation with a collector-level workspace. A private room still needs its own active grant.
- Photography and media share the own-upload role.
- Studio admin is global. Never grant that role for a partner room.

## Distribution boundaries

- Public website and exhibitions receive explicitly released material only.
- Private viewing rooms for Dallas, private collectors and auction houses require individual owner approval. The Dallas HTML is pending. Never put it in static assets, preview builds or a public bucket. Serve approved work selections only after a server-side entitlement check with revocation and expiry.
- Commerce may reference released editions via Shopify.
- CRM starts with contacts and requests. Future relationships, private prices, interests and agreements stay separate from public artwork records.

## Operations

After studio-intake.sql run portal.sql, portal-project.sql and portal-mail.sql in order, once. The first migration requires one active owner. In Supabase Vault store a sending-only Resend key as studio_resend_key and the verified sender as studio_from. Set up custom SMTP separately for external Auth delivery. The scheduled job processes one pending notice per minute, retries transient failures and never sends proof links. Accepted means provider acceptance only. Without credentials the queue waits. Test with a fresh external address before inviting partners.
