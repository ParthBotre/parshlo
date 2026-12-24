# Production cutover: staging data to parshlo.com

Status: **preparation**. This is the execution record for the first production launch. Update the checklist and change log after every completed step. Do not record passwords, tokens, private keys, customer records, or full backup contents here.

## Outcome and limits

- Run one production API, worker, PostgreSQL, Redis, and Caddy stack on a new **1 GB / $6 DigitalOcean Droplet**. Vercel continues to serve the web app. The old staging Droplet exists only through transfer and verification, then is destroyed after its data is archived and recoverable.
- The existing staging database is the source of truth until the write freeze. The new production database becomes the sole source of truth when production writes are enabled. Never allow both databases to accept real business writes at once.
- Preserve a frozen, protected copy of the old staging data for later tests. Restored test environments must use isolated credentials, a separate queue and storage bucket, and disabled real email delivery. Mask personal data when practical.
- Target **no missed writes during the planned cutover**. A single $6 server and daily backups cannot guarantee zero loss from a future server failure. Set the ongoing recovery target and offsite backup method before launch.
- Creating the second Droplet temporarily adds another $6/month rate, billed for its lifetime. Powering off the old Droplet does not stop its bill; destroy it only after the archive and production verification gates pass. Backups and snapshots can add storage charges.

## Services and planned changes

| Service                   | Cutover change                                                                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| GitHub and CI             | Review the worker throttle edits, merge `staging` into `main`, and build a tagged release.                                       |
| DigitalOcean              | Provision one $6 production Droplet; archive and destroy the old staging Droplet after verification.                             |
| PostgreSQL                | Restore the frozen source into a distinct production database; retain a verified old staging dump.                               |
| Redis and BullMQ          | Transfer or explicitly drain pending jobs and rate-limit state; run only the production worker after cutover.                    |
| API and worker containers | Deploy release images with production settings and the reviewed email throttle.                                                  |
| Caddy and TLS             | Serve `api.parshlo.com` securely on the new Droplet.                                                                             |
| Cloudflare DNS and Access | Point the production API to the new Droplet; retain staging-only Access protection and retire dead staging routes.               |
| Cloudflare R2             | Copy product objects to `parshlo-production` and remap image bucket references in the production database copy.                  |
| Vercel                    | Deploy `main` for `parshlo.com`/`www`; scope staging Preview settings to the `staging` branch, then retire the old staging site. |
| Auth0                     | Add production callback/origin settings and use the chosen production token boundary.                                            |
| Resend                    | Use approved production sender settings; verify delivery and daily throttling without duplicate sends.                           |
| Sentry                    | Separate production events and alerts from staging.                                                                              |
| Backups                   | Establish tested offsite production recovery and a protected archive of the old staging data.                                    |

## Verified starting state — 2026-12-24, America/Chicago

| Item            | Observation                                                                                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Source host     | DigitalOcean `168.144.68.124`; API, worker, PostgreSQL 16, Redis 7, and Caddy running.                                                                                                                                                           |
| Source database | `parshlo_oracle_next`; **631 orders**, **9 product-image records**, **37 Prisma migrations**. All nine image records point to `parshlo-staging`. Recheck all counts at freeze.                                                                   |
| Jobs            | `parshlo-email` and `parshlo-kyc`: zero waiting, active, delayed, or failed jobs at this observation. Recheck at freeze.                                                                                                                         |
| Source backup   | Daily local backup job exists. The 2026-12-24 database, Redis, and configuration files passed their recorded SHA-256 checks, and the database dump table of contents was readable. This is on the same Droplet and is **not** an offsite backup. |
| Capacity        | Source disk 69% used, about 7.4 GB free. New 1 GB host must be tested for memory, swap, and disk pressure before traffic.                                                                                                                        |
| Public routing  | `staging-api.parshlo.com/v1/health/ready` returned 200; `parshlo.com` returned 404; `api.parshlo.com` had no DNS record.                                                                                                                         |
| Code            | Local `staging` started at `bc34931` (`origin/staging`); local docs commits and the reviewed email-throttle edits are being pushed ahead of the `staging` → `main` PR.                                                                           |
| Oracle          | Its former staging VM is not part of this cutover. Keep its preserved disk/backup untouched until a separate retention decision.                                                                                                                 |

The older `docs/deploy.md`, `docs/release-process.md`, and `docs/STAGING_PRODUCTION_README.md` still contain Oracle-era deployment instructions. Do not use those commands for this cutover.

## Gate 0 — decisions and safe preparation

### Step 1: owner action checklist

1. **Choose the recovery target after launch.** State the maximum acceptable age of data after a sudden production-server loss (for example, 4 hours, 1 hour, or zero). The planned staging-to-production transfer can have zero missed writes by freezing writes before the final copy. A single $6 server with periodic backups cannot promise zero lost writes after a later failure; zero requires a different replicated design and budget.
2. **Choose the offsite backup budget and retention.** Approve a destination outside the production Droplet and how long copies are kept. The operator will configure encryption, automatic database/Redis/config backups, monitoring, and a test restore before launch. DigitalOcean's $6 Droplet price excludes optional backups and snapshots; record those charges before enabling them.
3. **Confirm the authentication boundary.** Recommended: keep the existing Auth0 tenant so current user identities remain intact, but create a separate production Regular Web Application and production API audience. The operator will set the production callback to `https://parshlo.com/api/auth/callback`, logout to `https://parshlo.com`, web origin to `https://parshlo.com`, and a matching audience in the production web and API. Keep staging's current application and URLs active through cutover. Do not send Auth0 secrets in chat.
4. **Make the needed consoles available.** Sign in to DigitalOcean, Auth0, Cloudflare, Vercel, and Resend when the operator reaches their setup gates. No owner action is needed in these consoles before the three decisions above; do not change DNS or delete staging yet.
5. **Review the release candidate.** The operator reviews and commits the email-throttle changes, opens the `staging` to `main` PR, and supplies the test results and exact release revision. Review and approve that PR before production images are built. The operator records the approved revision in this runbook.

The owner has already authorized a temporary second $6 Droplet for transfer and verification. The two Droplets bill concurrently until the old staging Droplet is destroyed; backup and snapshot charges are additional. Do not repeat this approval unless the actual plan or price changes.

- [x] Record source services, data counts, queue state, public routes, disk capacity, and repository state above.
- [x] Set a production backup destination **outside the production Droplet**, retention, encryption/key recovery, and a tested restore. Owner approved **$0 extra Cloudflare R2 private backup bucket** (WAL archiving + daily encrypted dumps, ~1–5 min worst-case crash risk) on 2026-12-24; planned cutover targets zero missed writes via write freeze. Setup and restore test happen in Gate 1 before freezing staging.
- [x] Decide whether production shares the current Auth0 tenant/API audience or receives separate production credentials and audience. Owner confirmed **existing Auth0 tenant with a separate production Regular Web Application and production API audience** on 2026-12-24. Test both environments in Gate 1/3.
- [x] Confirm the exact $6 Droplet size, region, and temporary overlap cost before creation. Owner already authorized the temporary second $6 Droplet; **no paid backup/snapshot add-ons** (using R2 free tier instead).
- [x] Review the uncommitted email daily-throttle changes. Owner confirmed Resend counts a multi-recipient email as 1. Commit the implementation and tests now; leave `scripts/backup-staging-do.sh` (staging-only, local-only) out of the release PR.
- [x] Run preliminary worker tests, typecheck, and lint on the local uncommitted changes with Node 22. All passed on 2026-12-24; this does not replace PR CI or prove the deployed image contains those changes.
- [ ] Merge the reviewed `staging` code into `main` through a PR. Require green lint, typecheck, tests, build, and the production image build. Record the release commit SHA and image digests. Do not build production from an uncommitted working tree.

**Stop gate:** keep staging live and unfrozen throughout Gate 0 and Gate 1. Only freeze staging (Gate 2) after all production infrastructure, Auth0, R2 backup + restore test, and candidate verification checks pass.

## Gate 1 — build an isolated production candidate

1. Create the new $6 production Droplet. Limit SSH to the operator's trusted address where practical; expose only 80/443 publicly. Keep PostgreSQL, Redis, and port 4000 on loopback/private Docker networking. Set up swap and monitor memory; the 1 GB size is a starting point, not a capacity guarantee.
2. Install Docker and Caddy. Create separate persistent PostgreSQL and Redis volumes. Keep production DB credentials and secrets out of Git and this runbook. Use a production-specific Caddy site for `api.parshlo.com` with the Cloudflare Origin CA certificate, readable by Caddy. Do not route public DNS to it yet.
3. Build API and worker images from the recorded `main` release in CI or on a larger build host, then transfer/pull them by immutable digest. Avoid building the full Node images on the 1 GB production host. Record disk and memory headroom.
4. Configure the production API and worker: production database/Redis URLs, `APP_ENV=production`, CORS and `WEB_BASE_URL` for `parshlo.com`, production Sentry environment, R2 production bucket access, and the reviewed Resend throttle. Keep the worker and outbound email disabled during rehearsal.
5. In Auth0, add production callback/logout/web origins while retaining staging URLs. In Vercel, set production values for `main` and scope staging Preview values to the `staging` branch. Prepare production domain assignments, but do not switch visitor traffic until Gate 3. Use an isolated preview or local test identity for rehearsal; the final production callback test happens after routing is active.
6. Create a **rehearsal** database from a recent staging dump. Use `pg_restore --exit-on-error --no-owner --no-privileges` into an empty database; run the exact release migrations. Verify the application starts against it. This is disposable rehearsal data, not the final copy.
7. Copy R2 product objects from `parshlo-staging` into `parshlo-production` without deleting the source. On the **production database copy only**, change `ProductImage.bucket` from `parshlo-staging` to `parshlo-production`. The API filters image rows by bucket, so object copying alone is insufficient. Check that every READY image key exists in the new bucket and its stored byte count matches; download and decode representative images.
8. Prepare a visible maintenance response for the freeze. Test the candidate through local Caddy: database readiness, catalog, product detail/images, auth configuration, and an isolated test order with a test identity if available. Verify the test does not send real mail or affect staging.
9. Configure offsite production backups and successfully restore one into a separate empty database. Record the restore time and checksum. A snapshot of the old staging Droplet is useful for archive/rollback but is not a substitute for ongoing production backups.

**Stop gate:** no cutover if the production candidate cannot start, validate its auth configuration, serve every expected image, process a safe test order, or restore its backup. Complete the final production-domain sign-in test immediately after Gate 3 routing.

## Gate 2 — final write freeze and consistent copy

1. Announce a short maintenance window to staff. Put staging web/API into an explicit maintenance state. Stop the **staging API first**, then the **staging worker**, and confirm no other process writes to its PostgreSQL, Redis, or R2 image bucket. Do not restart staging during the copy.
2. Record source database counts for **every public table**, migration history, maximum order update time, and current queue counts. A source count is a moving value until this freeze; do not rely on the 631-order baseline above.
3. Run a final custom-format `pg_dump` of `parshlo_oracle_next`. Validate its table of contents, compute SHA-256, and copy the dump and checksum both to the production host and to a protected location off the source Droplet. Check the checksum at each destination.
4. Save Redis, stop source Redis, and archive its persistent data. Include pending/delayed BullMQ jobs and limiter state. If the queues are empty, record that explicitly; do not silently discard the Redis state. Never run the source and destination workers against the same copied jobs at the same time.
5. Perform a final R2 sync. Record the expected READY image keys and sizes from the frozen database, and verify each object in `parshlo-production`.
6. Restore the final dump into a **fresh** production database with `pg_restore --exit-on-error`. Run only reviewed migrations. Compare all source/destination table counts and IDs **before** the intentional image-bucket remap; compare key records and integrity constraints. Then remap the production `ProductImage.bucket` values and repeat image checks. Row counts and a dump checksum alone do not prove that the live app works.
7. Restore Redis on production with its worker stopped. Take an initial offsite production backup and test that it is readable.

**Stop gate:** no DNS or Vercel switch if a dump, queue, image, migration, or data comparison fails. Keep the frozen source intact and investigate.

## Gate 3 — activate production and verify real operations

1. Start the production API and verify `/v1/health/ready`, public catalog/product detail, image GET, and protected-route behavior through local Caddy. Keep staging frozen.
2. Add/proxy `api.parshlo.com` to the production host in Cloudflare with Full (strict) TLS. Confirm `api.parshlo.com` health and images through the public route. Ensure Cloudflare Access protects staging only, not the production web or API.
3. Deploy `main` with production Vercel environment variables and bind `parshlo.com` and `www.parshlo.com`. Confirm `/` redirects to `/home`; check products, Protilo, gynae spotlight, About, and product images on desktop/mobile.
4. Test production sign-in as an authorized admin and buyer, historical orders, and one **controlled** new order. Record its ID and verify it appears only in production. Use an authorized test mailbox for an outbound email test, then start the production worker and confirm queue completion, Resend delivery, and daily throttling. Verify Sentry/environment and logs have no new errors.
5. Declare production the sole source of truth. Any new order or edit makes the old staging DB stale. Never restore the old staging dump over production or switch writers back to it without an explicit reconciliation plan.

**Rollback rule:** before any production write, traffic can return to the frozen staging source after verifying it is still intact. After the first production write, pause writes and fix forward or reconcile from production; a simple DNS rollback would lose new work.

## Gate 4 — archive and retire staging

1. Take a final protected staging archive: database dump, Redis state, configuration **without exposing secrets**, R2 object manifest, release SHA, and restore instructions. Keep two independently recoverable copies, at least one off the old Droplet. Restore-test the archive in isolation.
2. Confirm production backup automation, offsite retention, monitoring, disk headroom, and all acceptance checks. Record the cost of retained snapshots/storage.
3. Remove or replace `staging.parshlo.com` and `staging-api.parshlo.com` routing so visitors do not reach a dead backend. Keep the staging-only Access policy available if the test site may return later.
4. Destroy the old staging Droplet **only after** archive/restore verification. Check DigitalOcean for retained billable volumes, snapshots, backups, and reserved IPs. A powered-off Droplet still bills.
5. For future testing, restore the archived data into a local or temporary isolated environment, mask customer data where practical, and disable real email and production integrations. Destroy temporary test infrastructure after use.

## Change log

Append one line per action. Include the timestamp in America/Chicago, actor, target, outcome/evidence, and recovery path. Do not paste secrets or customer data.

| Time (Chicago) | Action                                                                                                                                                                       | Evidence / result                                                                                                                                                | Recovery path                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 2026-12-24     | Read-only baseline of DigitalOcean, queues, database, DNS/HTTP, and local code.                                                                                              | 631 orders; 9 staging-bucket images; 37 migrations; queues empty; staging API 200; production web 404 and API DNS absent.                                        | No live state changed.                                      |
| 2026-12-24     | Created this runbook.                                                                                                                                                        | Plan and gates are in version-controlled repository documentation.                                                                                               | Revert this documentation edit if the launch plan changes.  |
| 2026-12-24     | Marked Oracle-era guidance in `docs/deploy.md`, `docs/release-process.md`, and `docs/STAGING_PRODUCTION_README.md` as historical.                                            | Current DigitalOcean host and this runbook are linked from the three files.                                                                                      | Revert those documentation edits if infrastructure changes. |
| 2026-12-24     | Validated the source backup and focused worker checks.                                                                                                                       | Database, Redis, and config checksums OK; dump TOC readable; staging readiness 200. Worker tests 4/4, typecheck, lint, and runbook formatting passed on Node 22. | No live service changed.                                    |
| 2026-12-24     | Added the owner's Step 1 action checklist and reran local repository checks.                                                                                                 | `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` passed on Node 22 (Turborepo cache used).                                                           | No live service changed.                                    |
| 2026-12-24     | Recorded Gate 0 owner approvals (R2 free offsite backups + WAL archiving, separate Auth0 prod app/audience, Resend throttle approved as-is; keep staging live until Gate 2). | Decisions recorded in Gate 0 checklist; staging remains untouched.                                                                                               | Update decisions before Gate 1 if requirements change.      |

## Current next action

Commit the reviewed Resend throttle changes and this runbook update, push `staging`, and open the `staging` → `main` PR for CI. In parallel, begin Gate 1 production infrastructure setup (new $6 Droplet, private R2 backup bucket + WAL archiving, Auth0 production app/audience, Cloudflare/Vercel prod config) while keeping staging live and unfrozen until Gate 2.
