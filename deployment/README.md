# Deployment

The repository contains separate production containers for the API and browser client. The included Render blueprint creates both services and PostgreSQL, but it has not been deployed because no hosting credentials or target account were supplied.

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

