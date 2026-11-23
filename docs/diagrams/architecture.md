# CipherJournal Architecture Diagrams

These diagrams describe the implemented version 1 protocol.

## 1 System architecture

```mermaid
flowchart LR
    U[User] --> B[React browser client]
    subgraph Trusted client
      B --> K[Argon2id and HKDF key manager]
      B --> C[AES-GCM entry crypto]
      B --> T[Normalization and HMAC tokens]
    end
    B -->|HTTPS ciphertext and tokens| A[FastAPI cloud API]
    subgraph Untrusted cloud
      A --> DB[(PostgreSQL or SQLite)]
      DB --> E[Encrypted entries]
      DB --> I[Opaque inverted index]
      DB --> O[Search observations]
    end
```

## 2 Client and server trust boundary

```mermaid
flowchart TB
    subgraph Trusted
      P[Master password]
      R[Root and purpose keys]
      J[Journal plaintext]
      Q[Plaintext keyword]
    end
    subgraph Boundary[HTTPS boundary]
      X[Ciphertext, nonce, token, opaque ID]
    end
    subgraph Untrusted
      S[Storage and lookup service]
      M[Observable timing, equality, size and access sets]
    end
    P --> R
    R --> X
    J --> X
    Q --> X
    X --> S
    S --> M
```

## 3 Entry encryption workflow

```mermaid
flowchart LR
    A[Entry JSON] --> B[UTF-8 encode]
    B --> C[Random 96-bit nonce]
    C --> D[AES-256-GCM]
    E[Record ID and version AAD] --> D
    D --> F[Ciphertext with 128-bit tag]
    F --> G[Upload ciphertext, nonce and metadata]
```

## 4 Keyword token generation

```mermaid
flowchart LR
    A[Keyword] --> B[NFKC]
    B --> C[Lowercase en-US]
    C --> D[Trim and collapse whitespace]
    D --> E[Remove edge punctuation]
    E --> F[HMAC-SHA-256 with search key]
    F --> G[64-character opaque hex token]
```

## 5 Search protocol sequence

```mermaid
sequenceDiagram
    actor User
    participant Client
    participant Cloud
    participant DB
    User->>Client: Enter keyword
    Client->>Client: Normalize and HMAC
    Client->>Cloud: POST /api/search {token}
    Cloud->>DB: Indexed equality lookup
    DB-->>Cloud: Opaque IDs and ciphertext rows
    Cloud-->>Client: Matching encrypted records
    Client->>Client: AES-GCM verify and decrypt
    Client-->>User: Authenticated plaintext results
```

## 6 Database schema

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : owns
    USERS ||--o{ JOURNAL_ENTRIES : owns
    USERS ||--o{ SEARCH_INDEX : scopes
    USERS ||--o{ SEARCH_OBSERVATIONS : generates
    USERS ||--o{ AUDIT_EVENTS : generates
    JOURNAL_ENTRIES ||--o{ SEARCH_INDEX : referenced_by
    USERS { string id PK string email string auth_verifier_hash string kdf_salt int key_version }
    JOURNAL_ENTRIES { string id PK string user_id FK text ciphertext string nonce int ciphertext_bytes }
    SEARCH_INDEX { int id PK string user_id FK string token string entry_id FK }
    SESSIONS { string id PK string token_hash string csrf_hash datetime expires_at }
    SEARCH_OBSERVATIONS { int id PK string token int result_count string result_fingerprint }
```

## 7 Key derivation hierarchy

```mermaid
flowchart TB
    P[Master password] --> A[Argon2id 64 MiB, t=3, p=1]
    S[Per-account 128-bit salt] --> A
    A --> R[256-bit root material]
    R -->|HKDF info entry-encryption| E[Non-exportable AES key]
    R -->|HKDF info search-token| H[Non-exportable HMAC key]
    R -->|HKDF info authentication-verifier| V[Authentication verifier]
    V -->|Argon2id hash on server| D[(Stored verifier hash)]
```

## 8 Threat model

```mermaid
flowchart TD
    A[Honest-but-curious server] --> B[Can read ciphertext and metadata]
    C[Malicious storage server] --> D[Can alter, omit or replay records]
    D --> E[AES-GCM detects alteration]
    D --> F[Availability and rollback remain residual risks]
    G[Compromised client] --> H[Outside protocol protection]
```

## 9 Attack surface

```mermaid
flowchart LR
    A[Authentication endpoint] --> A1[Rate limiting and verifier hashing]
    B[Session cookie] --> B1[HttpOnly, expiry and revocation]
    C[Mutation API] --> C1[Authorization, CSRF and validation]
    D[Browser rendering] --> D1[React escaping and CSP deployment header]
    E[Database] --> E1[ORM parameters, constraints and scoped queries]
    F[Client endpoint] --> F1[Residual extension, XSS and keylogger risk]
```

## 10 Search leakage model

```mermaid
flowchart TB
    T1[Same token at time 1] --> E[Equality correlation]
    T2[Same token at time 2] --> E
    E --> F[Frequency profile]
    R[Returned opaque ID set] --> A[Access pattern]
    N[Number of returned IDs] --> Z[Result-size leakage]
    U[Index additions and removals] --> L[Update leakage]
    F --> I[Possible inference with auxiliary knowledge]
    A --> I
    Z --> I
```

