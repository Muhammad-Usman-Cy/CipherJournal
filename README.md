# CipherJournal

**Privacy-Preserving Searchable Encryption for Secure Cloud Journals**

CS-3002 Information Security, Topic 14: Searchable Encryption

CipherJournal is a complete browser-to-cloud demonstration of deterministic symmetric searchable encryption. The browser derives keys from a master password, encrypts journal entries with AES-256-GCM, converts normalized keywords into HMAC-SHA-256 tokens, and sends only ciphertext and opaque tokens to the storage API. The API performs indexed token equality lookups and returns only matching encrypted records. The browser verifies and decrypts them locally.

The design does not claim zero leakage. The server can correlate repeated tokens, result sizes, timing, update volume, and matching opaque record identifiers.

![CipherJournal landing page](docs/screenshots/landing.png)

## Objectives

- Implement real client-side authenticated encryption and deterministic SSE.
- Keep master passwords, raw keys, plaintext entries, and plaintext keywords away from the cloud server.
- Support persistent encrypted journal CRUD and indexed server-side lookup without downloading the full journal for an ordinary search.
- Demonstrate integrity protection, unauthorized-key failure, frequency analysis, search-pattern leakage, access-pattern leakage, and server compromise visibility.
- Measure performance rather than inventing results.

## Implemented features

- Registration and login with client Argon2id derivation and a separated authentication verifier.
- Non-exportable Web Crypto AES and HMAC keys held only in application memory.
- AES-256-GCM with fresh 96-bit nonces, 128-bit tags, versioned metadata, and record-bound AAD.
- NFKC keyword normalization and HMAC-SHA-256 deterministic tokens.
- Transactional add, update, delete, and index rebuild protocols.
- Encrypted search with token-only API requests and local authenticated decryption.
- Dashboard metrics derived from actual stored ciphertext, index rows, and search observations.
- Security laboratory with live client experiments and server-observer data.
- HttpOnly sessions, CSRF tokens, authorization checks, rate limiting, strict CORS, size limits, and security headers.
- SQLite for local development, PostgreSQL support for deployment, Alembic migrations, Docker configuration, and Render blueprint.
- Automated backend and frontend cryptographic tests, dependency audits, and reproducible benchmarks.

## Cryptographic design

### Key hierarchy

For each account, the client creates a random 128-bit salt. The browser applies Argon2id with 64 MiB memory, 3 iterations, parallelism 1, and a 256-bit output. HKDF-SHA-256 expands this root into separate purpose keys:

```text
Argon2id(master password, salt)
    |
    +-- HKDF info "cipherjournal/v1/entry-encryption" -> AES-256 key
    +-- HKDF info "cipherjournal/v1/search-token" -> HMAC-SHA-256 key
    +-- HKDF info "cipherjournal/v1/authentication-verifier" -> auth verifier
```

The server applies Argon2id again before storing the authentication verifier. This is a compact verifier-based classroom design, not a PAKE. A production system with stronger protection against a malicious authentication server should use OPAQUE or another reviewed augmented PAKE.

### Entry encryption

The encrypted payload contains the title, body, tags, category, date, and record ID. AES-GCM additional authenticated data is:

```text
cipherjournal|entry|v1|<record-id>
```

The API stores ciphertext, nonce, algorithm version, key version, size, and timestamps. Any ciphertext, nonce, AAD, tag, or key mismatch causes decryption to fail without displaying partial plaintext.

### Keyword canonicalization

Both indexing and searching apply this exact sequence:

1. Unicode NFKC normalization.
2. Locale-stable lowercase conversion using `en-US`.
3. Trim leading and trailing whitespace.
4. Collapse repeated whitespace.
5. Remove punctuation and symbols only at token edges.
6. Reject an empty normalized search term.

Tokenization uses Unicode letter and number boundaries and preserves meaningful internal apostrophes and hyphens. Each distinct normalized keyword becomes:

```text
token = HMAC-SHA-256(search_key, normalized_keyword)
```

### Search protocol

![Encrypted search workspace](docs/screenshots/encrypted-search.png)

1. The user enters a keyword in the browser.
2. The client normalizes the value and generates one HMAC token.
3. `POST /api/search` sends only `{ "token": "<64 hex characters>" }`.
4. The API performs an indexed equality lookup over `(user_id, token)`.
5. It returns the matching encrypted records.
6. The browser authenticates and decrypts each result.

The ordinary encrypted search endpoint never needs to return unrelated journal records.

## Threat model and leakage

The primary adversary is an honest-but-curious cloud service that follows the protocol but inspects stored data and queries. A limited malicious server may alter or omit stored data. AES-GCM detects modification, but the server can still deny service or replay an older valid record because version rollback protection is not implemented.

The server can observe:

- account, session, encrypted-record size, timestamps, and opaque identifiers;
- deterministic token equality and query frequency;
- result counts and matching record identifiers;
- access-set equality, timing, and update volume.

The server cannot directly obtain from its database:

- the master password or derived journal keys;
- plaintext titles, bodies, tags, categories, or dates;
- plaintext search terms.

Compromised user devices, malicious browser extensions, keyloggers, screen capture, coercion, and arbitrary script execution in the trusted client are outside the protocol guarantee.

## Architecture

The full set of ten Mermaid diagrams is in [docs/diagrams/architecture.md](docs/diagrams/architecture.md). It covers the system, trust boundary, encryption flow, token generation, search sequence, schema, key hierarchy, threat model, attack surface, and leakage model.

```text
frontend/src/crypto      Argon2id, HKDF, AES-GCM, HMAC and normalization
frontend/src/pages       Product UI and security laboratory
backend/app/api          Validated REST endpoints
backend/app/models.py    Encrypted persistence and observations
backend/tests            Authentication, authorization, search and security tests
research/benchmarks      Reproducible experiments
docs                     Report, presentation, diagrams and viva preparation
deployment               Hosting configuration and operational notes
```

## Technology stack

- React 19, TypeScript 5.9, Vite 8, Web Crypto API, hash-wasm Argon2id.
- FastAPI 0.165, Pydantic, SQLAlchemy 2.1, Alembic, Argon2-cffi.
- SQLite locally and PostgreSQL in production.
- Vitest, pytest, npm audit, pip-audit, and matplotlib benchmark charts.

## Local installation

Prerequisites: Node.js 24+, Python 3.12+, and npm.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
Set-Location frontend
npm install
```

Copy `.env.example` to `.env` and adjust exact origins when needed.

### Run the API

```powershell
Set-Location backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### Run the browser client

```powershell
Set-Location frontend
npm run dev
```

Open `http://localhost:5173`. Swagger documentation is at `http://localhost:8000/api/docs`.

## Tests and audits

```powershell
Set-Location backend
..\.venv\Scripts\python.exe -m pytest -q

Set-Location ..\frontend
npm test
npm run build
npm audit

Set-Location ..
.\.venv\Scripts\python.exe -m pip_audit -r backend\requirements.txt
```

Verified on 23 November 2026:

- Backend: 8 passed.
- Frontend cryptography: 8 passed.
- Frontend production build: passed.
- npm audit: 0 known vulnerabilities.
- pip-audit: 0 known vulnerabilities.

## Benchmarking

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
.\.venv\Scripts\python.exe research\benchmarks\benchmark.py
```

The latest run is stored in `research/results/benchmark_results.json` and CSV. On the recorded Windows 11 system with 12 logical CPUs:

| Measurement | Actual result |
|---|---:|
| Argon2id 64 MiB, 3 iterations | 268.564 ms median |
| AES-256-GCM encrypt 2 KiB | 0.0026 ms median |
| AES-256-GCM decrypt 2 KiB | 0.0031 ms median |
| HMAC-SHA-256 token | 0.0033 ms median |
| 10,000-entry plaintext scan | 3.4363 ms median |
| 10,000-entry encrypted index lookup | 0.2663 ms median |
| 10,000-entry index build, 200,000 rows | 14,878.0 ms |

The comparison is methodological, not a universal claim. The plaintext baseline scans in-memory keyword lists, while encrypted search uses a SQLite B-tree equality lookup. The encrypted design adds client token generation, ciphertext storage, index storage, and leakage trade-offs.

![Measured search latency](research/results/search_latency.png)

## REST API

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/bootstrap` | Retrieve public KDF metadata for an account |
| POST | `/api/auth/register` | Store a hashed derived auth verifier and start a session |
| POST | `/api/auth/login` | Verify derived authentication material |
| POST | `/api/auth/logout` | Revoke the session |
| GET/POST | `/api/journal` | List encrypted records or create one |
| GET/PUT/DELETE | `/api/journal/{id}` | Encrypted record operations |
| POST | `/api/journal/rebuild-index` | Replace token references transactionally |
| POST | `/api/search` | Lookup one opaque token |
| GET | `/api/search/metrics` | Non-plaintext storage and lookup metrics |
| GET | `/api/security/leakage` | Observed equality and access-pattern data |
| GET | `/api/security/compromise-view` | Server-visible compromise snapshot |
| GET | `/api/security/audit` | Active security configuration summary |
| GET | `/api/health` | Health check |

## Security laboratory

![Security laboratory](docs/screenshots/security-lab.png)

- Frequency analysis uses actual per-account token observation counts and clearly states its auxiliary-knowledge assumption.
- Search-pattern leakage compares normalized repeated queries and shows identical tokens.
- Access patterns use result-set fingerprints without revealing plaintext on the server.
- Tampering changes ciphertext and tag bytes and verifies failure.
- Unauthorized-key tests use an independent key and a changed nonce.
- Argon2id cost experiments execute locally with measured timings and a labeled weak demonstration password.
- The compromise view reads actual stored ciphertext, nonces, opaque IDs, token prefixes, and sizes.

## Deployment

`docker-compose.yml` runs PostgreSQL, the API, and the static frontend. `deployment/render.yaml` is a hosting blueprint. See [deployment/README.md](deployment/README.md) for the exact variables and same-site cookie recommendation.

The repository also includes Vercel configuration for serving the browser and
API on one HTTPS origin with managed PostgreSQL. See the deployment guide for setup.

## Recovery, password change, and rotation

There is no password recovery. A forgotten master password makes ciphertext unrecoverable. Key metadata is versioned, but the current release does not expose a password-change UI. A correct future password-change workflow must decrypt each entry with the old key, derive a new key hierarchy with a new salt, re-encrypt every entry with fresh nonces, regenerate all tokens, and commit the new ciphertext and index in a recoverable migration. Merely changing the authentication verifier would not rotate journal keys.

## Known limitations

- Deterministic SSE leaks equality, frequency, access patterns, result sizes, and update volume.
- No forward-private or backward-private SSE construction is implemented.
- No padded result sets, ORAM, private information retrieval, or query batching is implemented.
- Rollback detection and signed version history are not implemented.
- Authentication uses a separated verifier but not an augmented PAKE.
- Client compromise defeats confidentiality while keys are active.
- The in-process rate limiter is suitable for one classroom instance; horizontally scaled production requires a shared store such as Redis.
- Local schema creation at startup supports development; production operations should rely on Alembic release migrations.

## Demonstration sequence

1. Register and explain the local Argon2id delay.
2. Create an entry containing `security`, then show that the API stores only ciphertext.
3. Search `security`, inspect the HMAC token, and show local decryption.
4. Repeat the query and open the leakage dashboard.
5. Run the four integrity experiments.
6. Open the compromised-server snapshot and distinguish protected content from observable metadata.
7. Present the measured performance chart and limitations.

## Academic deliverables

- Technical report: `docs/report/CipherJournal_Technical_Report.pdf` and editable DOCX.
- Defense presentation: editable `docs/presentation/CipherJournal_Defense_Presentation.pptx` and PDF export.
- Speaker script: `docs/presentation/speaker-notes.md`.
- Viva preparation: `docs/viva/viva-questions.md`.
- Completion evidence: `docs/COMPLETION_CHECKLIST.md`.

## Team contributions

Replace these placeholders before submission:

- Member 1: cryptographic design and frontend key lifecycle.
- Member 2: backend, database, authentication, and deployment.
- Member 3: security experiments, testing, report, and presentation.

All three members should understand the complete protocol and participate in the defense.

