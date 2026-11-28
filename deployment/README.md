# Deployment

The repository contains separate production containers for the API and browser client. The included Render blueprint creates both services and PostgreSQL, but it has not been deployed because no hosting credentials or target account were supplied.

## Vercel

Import the repository with its root directory set to the repository root. The
checked-in Vercel configuration selects FastAPI and builds the Vite UI as part
of deployment. The browser and API share one HTTPS origin.

Attach a managed PostgreSQL database, such as Neon from the Vercel Marketplace,
and set its connection string as the project secret `DATABASE_URL` for
production. Use a separate database for previews if deploying them. The Vercel
entry point enables Secure and SameSite=Lax cookies by default. Local SQLite
data is excluded from the upload.

After deployment, check `/api/health`, then register a demo account, save an
entry, search for a word from it, and check persistence after signing in again.

## Required production settings

- `DATABASE_URL`: PostgreSQL connection string.
- `FRONTEND_ORIGINS`: exact HTTPS frontend origin. Do not use a wildcard with credentialed requests.
- `SESSION_COOKIE_SECURE=true`.
- `SESSION_COOKIE_SAMESITE=none` for different frontend and API sites, or `lax` behind one same-site reverse proxy.
- `ENVIRONMENT=production`.
- `VITE_API_URL`: public HTTPS API base ending in `/api`.

Run `alembic upgrade head` as a release command before starting a new backend version. Use a managed secret store for database credentials. Terminate TLS at the hosting platform or reverse proxy. Restrict database access to the API service.

## Same-site recommendation

The strongest simple deployment serves the frontend and proxies `/api` on one site. This keeps cookies first party and allows `SameSite=Lax`. If separate sites are necessary, use `Secure; SameSite=None`; the implemented CSRF token check remains mandatory.

