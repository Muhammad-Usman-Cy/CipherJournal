# CipherJournal Viva Questions and Answers

## Cryptographic design

1. **Why use AES-GCM instead of AES-CBC?**  AES-GCM provides confidentiality and integrity in one reviewed AEAD construction. CBC alone does not authenticate ciphertext and would require a correctly composed MAC.
2. **Why must every encryption use a new nonce?**  Reusing a nonce with the same GCM key can reveal relationships between plaintexts and can enable authentication forgeries. CipherJournal generates a fresh random 96-bit nonce for every save.
3. **What does the GCM tag protect?**  It authenticates the ciphertext and the additional authenticated data. A changed ciphertext, record binding, nonce, or tag causes decryption to fail.
4. **What is additional authenticated data here?**  The string `cipherjournal|entry|v1|record-id`. It binds a ciphertext to its record identifier and algorithm context without encrypting that context.
5. **Why derive separate keys?**  Key separation limits cross-protocol interactions and makes the intended use of each key explicit. AES and HMAC never share the same raw key.
6. **What does Argon2id provide?**  Memory-hard password derivation that raises the cost of offline guesses while balancing resistance to side-channel and GPU attacks.
7. **Why is the salt public?**  A salt prevents precomputed tables and ensures equal passwords derive different roots. It does not need secrecy, only uniqueness and unpredictability at account creation.
8. **What role does HKDF play after Argon2id?**  HKDF expands the root into independent fixed-length purpose keys using domain-separated `info` strings.
9. **Write the token equation.**  `t_w = HMAC-SHA-256(K_search, Normalize(w))`.
10. **Why is HMAC better than an unkeyed keyword hash?**  An unkeyed hash lets the server test dictionary guesses directly. HMAC requires the secret search key, although frequency and auxiliary information can still support inference.
11. **Why are tokens deterministic?**  The server needs equality to map the same normalized keyword to the same index label. That efficiency directly causes search-pattern leakage.
12. **Can two different keywords produce the same HMAC?**  A collision is theoretically possible but computationally negligible for a 256-bit output. Semantic normalization collisions are a more practical concern, so normalization remains conservative.

## Architecture and protocol

13. **Where is the trust boundary?**  Plaintext, passwords, and journal keys live in the browser. The API and database are treated as untrusted for confidentiality.
14. **Does the backend ever encrypt an entry?**  No. It validates and stores client-produced ciphertext and tokens.
15. **How does the inverted index work?**  Each row associates a per-user opaque token with an opaque entry ID. A composite database index supports equality lookup.
16. **How does an update prevent stale keywords?**  One database transaction replaces all index rows for that entry before inserting the new unique token set.
17. **How does deletion maintain consistency?**  Foreign-key cascade removes index references, and the service records a non-sensitive audit event.
18. **Why can the journal list download all encrypted entries while search does not?**  The list view needs the user's whole journal overview. The ordinary keyword-search path returns only token matches, satisfying the efficient search objective.
19. **What does the authentication server store?**  A server-side Argon2 hash of the separated client-derived authentication verifier, public KDF metadata, and session metadata. It never stores the password or journal keys.
20. **Why is the authentication design not OPAQUE?**  The project implements a compact separated-verifier design suitable for the course scope. It honestly identifies an augmented PAKE as a stronger production improvement.
21. **How are sessions protected?**  Random tokens are stored only as SHA-256 digests, sent in HttpOnly cookies, scoped by expiry and revocation, and paired with a CSRF token for mutations.
22. **How are SQL injection attempts handled?**  Pydantic validates input and SQLAlchemy or explicit SQLite parameter binding supplies values separately from SQL syntax.

## Leakage and attacks

23. **What exactly leaks from repeated searches?**  Equal tokens, query frequency, result count, timing, and overlapping opaque record identifiers.
24. **Can the server always identify a keyword from frequency?**  No. It needs auxiliary assumptions about likely keyword distributions, and multiple words may have similar frequencies.
25. **What is access-pattern leakage?**  The server sees which opaque record IDs each token returns and can correlate searches with equal or overlapping sets.
26. **What is update leakage?**  The server observes when index rows and ciphertext records are added, replaced, or deleted and can measure their volume.
27. **What does the tampering experiment prove?**  AES-GCM detects modification under the tested key, nonce, ciphertext, AAD, and tag. It does not prevent deletion or denial of service.
28. **Does AES-GCM stop rollback attacks?**  No. An older authentic ciphertext can still verify. Preventing rollback needs trusted monotonic state, signed version history, or another freshness mechanism.
29. **What happens with a wrong password?**  It derives different purpose keys and a different authentication verifier. Login fails; even if ciphertext were obtained, GCM authentication would fail under the wrong entry key.
30. **What does a compromised server still learn?**  User and session metadata, ciphertext sizes, nonces, opaque IDs, tokens, equality, result sizes, access sets, timing, and updates.
31. **What defeats the protocol entirely?**  A compromised endpoint while keys or plaintext are active, including malicious extensions, injected scripts, keyloggers, or arbitrary device access.
32. **How could leakage be reduced in future work?**  Forward-private SSE, padded or batched queries, ORAM, PIR, result padding, periodic index rebuilding, and hiding timing. Each adds cost and complexity.

## Performance and evaluation

33. **Why was encrypted index search faster than the plaintext baseline at 10,000 entries?**  The comparison used a SQLite B-tree equality index for tokens and a linear in-memory scan for plaintext. The result demonstrates the data structures, not a universal advantage of encryption.
34. **What overhead does AES-GCM add?**  Twelve nonce bytes and sixteen tag bytes in binary, plus representation overhead when Base64 encodes the ciphertext and nonce.
35. **Why report medians and p95?**  The median shows typical behavior, while p95 exposes slower tail behavior that the average can hide.
36. **What dominated the measured client cost?**  Argon2id key derivation at roughly hundreds of milliseconds. AES-GCM and HMAC operations were much smaller for the tested payload.
37. **Why is index storage much larger than plaintext keyword bytes?**  Each index row stores a 64-character token, record ID, SQLite row structure, uniqueness constraint, and B-tree index pages.
38. **Can these numbers predict cloud latency?**  No. Cloud hardware, PostgreSQL, network delay, concurrency, cold starts, and deployment configuration differ.

## Difficult examiner questions

39. **Is this searchable encryption formally proven secure?**  The project composes standard primitives in a deterministic inverted-index protocol and defines its leakage, but it does not present a full simulation-based security proof or claim the properties of a named forward-private SSE scheme.
40. **Why expose the KDF salt before authentication?**  The client needs public KDF metadata to derive the verifier. This can reveal account existence in the current API. A production system could use a constant-shape response or an OPAQUE-style flow.
41. **Could the server replace the JavaScript and steal keys?**  If the server serving the client becomes malicious, it could deliver altered code. Mitigations include independent static hosting, reproducible builds, subresource integrity where applicable, signed desktop clients, and strict deployment controls. This is outside the basic storage-server model.
42. **Why is search history private if the server observes searches?**  Only the displayed browser-side history is private and ephemeral. The server still records opaque observation data, which the UI explains.
43. **Does a keyed HMAC hide low-entropy words perfectly?**  It prevents direct offline testing without the key, but it does not remove equality, result-set, or distribution leakage.
44. **What happens during password change?**  A secure change requires decrypting and re-encrypting every entry with new keys, regenerating tokens, and committing an atomic migration. The current UI does not implement this workflow.
45. **Why not store keys in localStorage?**  Persistent browser storage expands exposure to XSS and leaves keys after logout. CipherJournal keeps non-exportable CryptoKey objects in memory and requires re-authentication after refresh.

## Demonstration failure contingencies

- If the network fails, run the API and frontend locally and demonstrate the same protocol with SQLite.
- If a hosting cold start delays login, explain the API health check and continue with the architecture slide while it starts.
- If the test account is empty, create one entry containing `security`, `project`, and `university` before the search demonstration.
- If a live benchmark is slow, show the committed JSON, CSV, method, and environment, then run only the 100-entry case.
- If a browser loses keys after refresh, explain that volatile key removal is expected and log in again.
- If a ciphertext has been intentionally corrupted, use the lab fixture rather than modifying the demonstration journal.

## Three-member defense division

- **Member 1:** problem, SSE concept, key hierarchy, normalization, AES-GCM, and HMAC mathematics.
- **Member 2:** architecture, API, database, journal workflow, authentication, deployment, and live CRUD/search demonstration.
- **Member 3:** threat model, attack experiments, leakage, performance, limitations, and future work.

Every member should be prepared to answer questions outside the assigned speaking segment.

