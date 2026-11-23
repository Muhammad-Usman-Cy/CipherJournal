# CipherJournal defense speaker notes

Target length: 12–15 minutes plus the live demonstration. Every slide in the PPTX also contains embedded speaker notes.

1. **Cover** — Ordinary cloud search usually requires the service to read documents or queries. CipherJournal moves encryption and token generation into the browser.
2. **Privacy gap** — Define the narrow research question: useful exact-keyword search while journal plaintext and raw queries stay outside cloud storage.
3. **Objectives** — This is an implementation study, not a claim of a new primitive. Highlight authenticated failure, measurable leakage, and reproducibility.
4. **Threat model** — Trust the authenticated browser session. Treat network payloads, the storage service, and database snapshots as untrusted for content confidentiality.
5. **Architecture** — React performs cryptography, FastAPI authorizes and validates, and PostgreSQL/SQLite stores encrypted envelopes and the token index.
6. **Key hierarchy** — Argon2id makes password guessing expensive; HKDF creates independent encryption, search, and verifier material.
7. **Write protocol** — Normalize and tokenize locally, encrypt with a fresh GCM nonce and record-bound AAD, then send ciphertext, nonce, versions, and tokens. The AAD is reconstructed from the protocol constant and entry ID rather than stored.
8. **Search protocol** — The server gets one deterministic HMAC token, resolves equality, and returns ciphertext. Determinism enables search and causes equality leakage.
9. **Data model** — Owner scoping prevents cross-account lookup. The database contains ciphertext, tokens, identifiers, and operational metadata—not journal plaintext.
10. **Landing page** — The interface explains the trust boundary before asking the user to rely on it.
11. **Encrypted search** — In the live demo, point to the 64-hex token, six-stage trace, and authenticated local decryption.
12. **Security lab** — Run the integrity experiments, equality experiment, and compromised-server view. Use the screenshot if the network or browser fails.
13. **Leakage** — Deliver the exact security boundary. Protected: journal prose, raw queries, and keys. Leaked: equality, repetition, access sets, sizes, and timing.
14. **Failure experiments** — Modified ciphertext, key, nonce, or tag is rejected. No unauthenticated bytes are decoded.
15. **Lookup benchmark** — At 10,000 entries, median indexed lookup was 0.266 ms locally. Do not imply the plaintext scan and encrypted index have identical security semantics.
16. **Storage benchmark** — The 10,000-entry workload created 200,000 index rows and about 52 MiB of SQLite storage; build time was about 14.9 seconds.
17. **Verification** — Report 8 backend tests, 8 frontend crypto tests, a production build, zero audit findings at verification, browser workflow completion, and responsive visual QA.
18. **Deployment** — Local and container deployment are complete. A public URL still requires team-owned provider credentials, secrets, migrations, TLS, and smoke testing.
19. **Roadmap** — Prioritize browser hardening and recovery policy, then forward-private SSE, verifiability, leakage reduction, scale, and sharing.
20. **Conclusion** — Close with the exact claim: “CipherJournal is a client-side encrypted journal with deterministic SSE-style exact-keyword tokens under a documented leakage profile.”

## Live demonstration sequence

1. Open the landing page and state the trust boundary.
2. Log in and create a synthetic journal entry.
3. Show that the stored/server-visible value is ciphertext plus tokens.
4. Search one keyword and follow the token-only protocol trace.
5. Run tamper and wrong-key experiments.
6. Run equality leakage and state what the server can infer.

## Team handoff

- Member 1: client cryptography, normalization, key lifecycle, and live search.
- Member 2: backend, authorization, database, containers, and deployment.
- Member 3: security analysis, experiments, benchmarks, limitations, and closing.
