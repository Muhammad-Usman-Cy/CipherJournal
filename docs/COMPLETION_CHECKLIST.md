# CipherJournal Completion Evidence

Status recorded on 23 November 2026. A checked item includes a repository path or executed result.

- [x] Real client-side diary encryption: `frontend/src/crypto/sse.ts`.
- [x] Authenticated encryption: AES-256-GCM with 96-bit nonce, 128-bit tag, and AAD.
- [x] Password-based derivation: Argon2id in `keyManagement.ts`.
- [x] Independent keys: three HKDF `info` labels.
- [x] Deterministic tokens: HMAC-SHA-256 and tested normalization.
- [x] Persistent encrypted index: `search_index` table with constraints and database index.
- [x] Server token lookup: `POST /api/search`.
- [x] Local result decryption: encrypted-search page.
- [x] Functional CRUD: browser QA and API tests.
- [x] Sessions and CSRF: HttpOnly cookie, revocation, expiry, and CSRF header.
- [x] No plaintext keyword in search request: validated fixed 64-hex schema and frontend request.
- [x] No plaintext entry columns: database model inspection and API tests.
- [x] Honest leakage demonstration: security laboratory and `/api/security/leakage`.
- [x] Frequency analysis: real observation counts plus documented auxiliary assumptions.
- [x] Search-pattern experiment: repeated normalized tokens.
- [x] Access-pattern experiment: result-set fingerprint observations.
- [x] Ciphertext tampering: live browser QA showed expected rejection.
- [x] Unauthorized-key experiment: wrong key, nonce, and tag all rejected.
- [x] Reproducible benchmarks: JSON, CSV, script, and two charts.
- [x] Automated tests: 8 backend and 8 frontend tests passed.
- [x] Responsive interface: browser QA at desktop and 390 px width.
- [x] Interactive protocol visualization: search page live trace.
- [x] Ten architecture diagrams: `docs/diagrams/architecture.md`.
- [x] Complete README: root `README.md`.
- [x] Technical report: PDF and editable DOCX under `docs/report`.
- [x] Presentation: 20-slide deck and speaker script under `docs/presentation`.
- [x] Viva preparation: 45 questions plus contingencies and role division.
- [x] Deployment configuration: Docker, Compose, Render, migrations, environment template.
- [x] Frontend production build: Vite 8 build passed.
- [x] End-to-end demonstration: registration-compatible login, encrypted create, token search, decryption, and integrity lab verified in browser.
- [ ] Public cloud deployment: requires the team's hosting credentials and chosen public domains.
- [ ] GitHub publication: requires the team's repository account and final member identities.
- [ ] Password-change and full key-rotation UI: version metadata and strategy documented, but migration workflow is not implemented.
- [ ] Formal forward-private SSE: outside the assigned deterministic-token construction.

