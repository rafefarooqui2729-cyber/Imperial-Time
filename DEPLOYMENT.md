# Imperial Time Luxe — Deployment Guide

This document describes how to take the completed application from the current local
PostgreSQL setup to a production deployment. Nothing here should be performed without
approval, and the local recovered database must not be exposed to the public internet.

---

## 1. Environment variables

Required in production:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string for a reachable production database. |
| `SESSION_SECRET` | At least 32 random characters; signs admin session JWTs. |
| `SITE_URL` | Canonical public origin, e.g. `https://www.example.com`. |
| `DEMO_MODE` | Must be `false` (or unset) for the database-backed site. |
| `BLOB_READ_WRITE_TOKEN` | Required on Vercel for media uploads and browser uploads above 4 MB. |
| `UPLOAD_DIR` | Directory for uploaded media when no Blob store is configured. |

Optional:

| Variable | Purpose |
| --- | --- |
| `WHATSAPP_NUMBER` | Digits-only fallback when the admin setting is empty. |
| `CONTACT_EMAIL` | Fallback contact email when the admin setting is empty. |
| `COOKIE_SECURE` | Set to `true` when serving over HTTPS if the proxy does not send `x-forwarded-proto`. |
| `DB_SSL`, `DB_SSL_REJECT_UNAUTHORIZED` | Enable TLS for hosted PostgreSQL. |
| `DB_POOL_MAX`, `DB_IDLE_TIMEOUT_MS`, `DB_CONNECTION_TIMEOUT_MS` | Optional pool tuning. |
| `BLOB_STORE_ID` | Optional; combined with `VERCEL_OIDC_TOKEN` for server-side Blob access. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Only for provisioning the first admin when the table is empty. |

Never commit `.env` or production secrets.

---

## 2. Database hosting

The recovered database is local (`127.0.0.1:5435`) and **cannot** be reached by Vercel.
For deployment:

1. Provision PostgreSQL 17 with a hosting provider that is accessible from the chosen
   runtime (with TLS).
2. Create a least-privileged application user and database.
3. Create a verified backup before any data move.
4. Restore the recovered dump into the hosted database using `pg_restore` (custom-format
   dump). Do not use destructive flags.
5. Verify row counts and admin login before pointing production at it.
6. Keep the local instance private; do not open port 5435 to the internet.

The application schema is defined by `drizzle/0000_worried_shen.sql` plus the additive
`drizzle/0001_dashing_rhino.sql` (product colours). Migration history is tracked in
`drizzle.__drizzle_migrations`.

### Schema changes

`drizzle/0001_dashing_rhino.sql` adds `products.colors` (`jsonb NOT NULL DEFAULT '[]'`).
It is additive: existing products keep their data and receive an empty colour list, so no
colour is invented for them. Apply it before running a build that reads product colours:

```bash
npm run db:migrate
```

No other schema change is required. The `settings` table is a key/value store and already
supports the settings added to the admin panel.

For future changes:

```bash
npm run db:generate
npm run db:migrate
```

Review generated SQL first. The project rules prohibit destructive migrations, resets,
truncation, or replacing real records. Take a backup before migrating production.

---

## 3. Media storage

Uploads use one of two drivers, selected automatically:

- **Vercel Blob** when `BLOB_READ_WRITE_TOKEN` is set (recommended on Vercel). Images are
  validated with sharp, converted to WebP at 480/960/1600 px, and stored publicly. GLB
  models are validated by their binary header. Files above 4 MB are uploaded by the
  browser directly to Blob through an authenticated token exchange
  (`/api/admin/upload/blob`), then re-validated and optimised server-side by
  `/api/admin/upload/finalize`. The temporary `tmp/` copy is deleted after processing,
  and abandoned temporary uploads older than one hour are cleaned up.
- **Local filesystem** otherwise (development/VPS). Files go to `UPLOAD_DIR` and are
  served through `/api/media/[name]`.

The Blob store must be public (`imperial-time-luxe-media`, region BOM1). Add
`BLOB_READ_WRITE_TOKEN` in the Vercel project's environment (Storage → store → Projects →
connect, with "Add a read-write token env var"). The static token is required to mint
browser upload tokens; `BLOB_STORE_ID` with `VERCEL_OIDC_TOKEN` can authenticate
server-side writes but cannot replace it for large browser uploads.

Existing local uploads are not migrated automatically: re-upload them through the admin,
or copy `storage/uploads` into the Blob store and update the URLs stored in
`products.images`, `products.model3d`, and `brands.logo_url`.

Do not store image binaries in PostgreSQL. Only validated media is written to the public
store; no secrets or private files are uploaded. The media route sets a fixed content type
and `X-Content-Type-Options: nosniff`.

---

## 4. Vercel deployment outline

1. Push the repository to the approved remote (do not push without approval).
2. Import the project into Vercel.
3. Add the environment variables from section 1. Use a hosted PostgreSQL URL, not
   `127.0.0.1`.
4. Ensure `SESSION_SECRET` is unique to production and at least 32 characters.
5. Set `SITE_URL` to the canonical HTTPS origin; set `COOKIE_SECURE=true` if needed.
6. Connect the Blob store and set `BLOB_READ_WRITE_TOKEN` before enabling product image
   uploads (section 3).
7. Deploy, then verify:
   - `/api/health` returns `{"ok":true,"database":"connected"}`
   - public pages show real catalogue records
   - admin login works with the existing account
   - a temporary product create/edit/delete round-trip succeeds
   - uploads are readable from the production media URL
8. Do not run `db:seed` against production: it must not replace real inventory.

---

## 5. Admin account management

- The existing admin account is preserved. Do not reset its password without approval.
- To provision an admin only when the table is empty, set `ADMIN_EMAIL` and
  `ADMIN_PASSWORD` (minimum 10 characters) and sign in once.
- To intentionally rotate a password, use a controlled one-off script or the
  `npm run admin:create` script with the target email; review the script before running it
  in production. It updates the password hash for an existing email.
- Passwords are stored as bcrypt hashes (cost 12). Sessions are signed JWTs in an
  `HttpOnly`, `SameSite=Strict` cookie, expire after 8 hours, and are cleared on logout.
- Login is rate-limited per IP and per email. Admin API writes require a same-origin
  request and a valid session.

---

## 6. Backup and restoration

Before any deployment or migration:

```bash
pg_dump --format=custom --file=imperial_time_luxe_YYYY-MM-DD.dump "$DATABASE_URL"
```

Restore into a new empty database (never over the live one without approval):

```bash
pg_restore --clean --if-exists --no-owner --dbname="$TARGET_DATABASE_URL" backup.dump
```

`--clean` is destructive; use it only against a verified new target database. Keep the
recovered dump and `.env.before-recovery-2026-12-10` untouched.

Media backup: archive `storage/uploads` on the same schedule when using the filesystem
driver. With Vercel Blob, export the store from the Vercel dashboard if an independent copy
is required.

---

## 7. Production security checklist

- [ ] HTTPS only; `SESSION_SECRET` set and not reused.
- [ ] `DEMO_MODE=false`.
- [ ] Database reachable only over TLS from the application; no public exposure.
- [ ] `COOKIE_SECURE=true` when the proxy does not set `x-forwarded-proto=https`.
- [ ] `/admin` and `/api/admin` return `no-store` and are disallowed in `robots.txt`.
- [ ] Upload directory is not served as executable static content.
- [ ] Backups tested by restoring into a separate database.
- [ ] Login rate limiting effective behind the chosen proxy (configure trusted proxy
      headers so client IPs are correct).
- [ ] No credentials in logs, client bundles, screenshots, or repository history.
- [ ] Admin account password rotated through an approved process if it was ever shared.

---

## 8. Local startup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Admin sign-in: `http://localhost:3000/admin/login`.

Production build check:

```bash
npm run verify
npm run start
```

Local database settings remain in `.env` and must not be changed to demo mode.
