from __future__ import annotations

import json
from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "report"
RESULTS = ROOT / "research" / "results" / "benchmark_results.json"

NAVY = "07131F"
BLUE = "39BCEB"
MID = "1B3145"
TEXT = "182432"
MUTED = "536779"
LIGHT = "E9F2F8"
WHITE = "FFFFFF"


def shade(cell, fill: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def border_table(table) -> None:
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = OxmlElement(f"w:{edge}")
        tag.set(qn("w:val"), "single")
        tag.set(qn("w:sz"), "4")
        tag.set(qn("w:color"), "B9C9D6")
        borders.append(tag)
    tbl_pr.append(borders)


def set_cell_text(cell, text: str, *, bold=False, color=TEXT, size=9) -> None:
    cell.text = ""
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(text)
    r.bold = bold
    r.font.name = "Aptos"
    r.font.size = Pt(size)
    r.font.color.rgb = RGBColor.from_string(color)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def add_table(doc: Document, headers: list[str], rows: list[list[str]], widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    for i, h in enumerate(headers):
        set_cell_text(table.rows[0].cells[i], h, bold=True, color=WHITE, size=9)
        shade(table.rows[0].cells[i], MID)
    for r_idx, row in enumerate(rows):
        cells = table.add_row().cells
        for i, value in enumerate(row):
            set_cell_text(cells[i], str(value), size=8.5)
            if r_idx % 2:
                shade(cells[i], "F4F8FB")
    border_table(table)
    if widths:
        for row in table.rows:
            for i, width in enumerate(widths):
                row.cells[i].width = Inches(width)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)
    return table


def add_bullets(doc: Document, items: list[str]) -> None:
    for item in items:
        p = doc.add_paragraph(style="List Bullet")
        p.add_run(item)


def add_numbered(doc: Document, items: list[str], *, compact: bool = False) -> None:
    for number, item in enumerate(items, start=1):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.28)
        p.paragraph_format.first_line_indent = Inches(-0.28)
        if compact:
            p.paragraph_format.space_after = Pt(0)
        prefix = p.add_run(f"{number}.  ")
        prefix.bold = True
        body = p.add_run(item)
        if compact:
            prefix.font.size = Pt(9)
            body.font.size = Pt(9)


def add_code(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.style = doc.styles["Code Block"]
    p.add_run(text)


def add_caption(doc: Document, text: str) -> None:
    p = doc.add_paragraph(text)
    p.style = doc.styles["Caption"]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER


def heading(doc: Document, text: str, level=1) -> None:
    doc.add_heading(text, level=level)


def new_page(doc: Document) -> None:
    doc.add_page_break()


def add_image(doc: Document, rel_path: str, caption: str, width=6.6) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(ROOT / rel_path), width=Inches(width))
    add_caption(doc, caption)


def configure_document(doc: Document) -> None:
    sec = doc.sections[0]
    sec.page_width = Inches(8.5)
    sec.page_height = Inches(11)
    sec.top_margin = Inches(0.7)
    sec.bottom_margin = Inches(0.7)
    sec.left_margin = Inches(0.78)
    sec.right_margin = Inches(0.78)

    normal = doc.styles["Normal"]
    normal.font.name = "Aptos"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = RGBColor.from_string(TEXT)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.08

    for name, size, color in (("Title", 30, NAVY), ("Heading 1", 20, NAVY), ("Heading 2", 14, MID), ("Heading 3", 11, MID)):
        s = doc.styles[name]
        s.font.name = "Aptos Display"
        s.font.size = Pt(size)
        s.font.bold = True
        s.font.color.rgb = RGBColor.from_string(color)
        s.paragraph_format.space_before = Pt(10)
        s.paragraph_format.space_after = Pt(6)

    caption = doc.styles["Caption"]
    caption.font.name = "Aptos"
    caption.font.size = Pt(8.5)
    caption.font.italic = True
    caption.font.color.rgb = RGBColor.from_string(MUTED)

    if "Code Block" not in [s.name for s in doc.styles]:
        code = doc.styles.add_style("Code Block", WD_STYLE_TYPE.PARAGRAPH)
    else:
        code = doc.styles["Code Block"]
    code.font.name = "Cascadia Mono"
    code.font.size = Pt(7.5)
    code.font.color.rgb = RGBColor.from_string("DDEBFA")
    code.paragraph_format.left_indent = Inches(0.16)
    code.paragraph_format.right_indent = Inches(0.16)
    code.paragraph_format.space_before = Pt(5)
    code.paragraph_format.space_after = Pt(7)
    code.element.get_or_add_pPr().append(OxmlElement("w:shd"))
    code.element.pPr[-1].set(qn("w:fill"), NAVY)

    for section in doc.sections:
        footer = section.footer.paragraphs[0]
        footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = footer.add_run("CipherJournal  |  Privacy-Preserving Searchable Encryption")
        run.font.name = "Aptos"
        run.font.size = Pt(8)
        run.font.color.rgb = RGBColor.from_string(MUTED)


def cover(doc: Document) -> None:
    for _ in range(3):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("CIPHER")
    r.bold = True
    r.font.name = "Aptos Display"
    r.font.size = Pt(17)
    r.font.color.rgb = RGBColor.from_string(NAVY)
    r2 = p.add_run("JOURNAL")
    r2.bold = True
    r2.font.name = "Aptos Display"
    r2.font.size = Pt(17)
    r2.font.color.rgb = RGBColor.from_string(BLUE)

    t = doc.add_paragraph("Privacy-Preserving Searchable Encryption\nfor Secure Cloud Journals")
    t.style = doc.styles["Title"]
    t.alignment = WD_ALIGN_PARAGRAPH.CENTER
    t.paragraph_format.space_before = Pt(18)
    t.paragraph_format.space_after = Pt(22)

    s = doc.add_paragraph("FINAL YEAR PROJECT TECHNICAL REPORT")
    s.alignment = WD_ALIGN_PARAGRAPH.CENTER
    rr = s.runs[0]
    rr.bold = True
    rr.font.name = "Aptos"
    rr.font.size = Pt(12)
    rr.font.color.rgb = RGBColor.from_string(MID)

    doc.add_paragraph()
    add_table(doc, ["Submission field", "Value"], [
        ["Project team", "Three-member team — insert student names and registration numbers before submission"],
        ["Supervisor", "Insert supervisor name"],
        ["Department / university", "Insert official department and university name"],
        ["Submission date", date.today().strftime("%d %B %Y")],
        ["Repository", "Complete local source repository; GitHub publication remains a deployment step"],
    ], widths=[1.7, 4.8])

    q = doc.add_paragraph("“The cloud stores ciphertext and deterministic search tokens; cryptographic keys remain in the browser session.”")
    q.alignment = WD_ALIGN_PARAGRAPH.CENTER
    q.paragraph_format.space_before = Pt(28)
    for r in q.runs:
        r.italic = True
        r.font.size = Pt(12)
        r.font.color.rgb = RGBColor.from_string(MUTED)
    new_page(doc)


def build() -> Path:
    OUT.mkdir(parents=True, exist_ok=True)
    data = json.loads(RESULTS.read_text(encoding="utf-8"))
    doc = Document()
    configure_document(doc)
    cover(doc)

    heading(doc, "Declaration and scope")
    doc.add_paragraph(
        "This report documents the implemented CipherJournal prototype, its reproducible tests, measured performance, and residual leakage. It is an educational research system rather than a claim of production-grade searchable encryption. Names and institutional fields on the cover are intentionally left as explicit submission placeholders because they were not supplied."
    )
    heading(doc, "Abstract")
    doc.add_paragraph(
        "CipherJournal is a full-stack secure journal that lets a client search encrypted entries without giving the storage server journal plaintext or raw keywords. The browser derives a master secret with Argon2id, separates encryption and search keys with HKDF-SHA-256, encrypts each entry using AES-256-GCM with a fresh 96-bit nonce and authenticated associated data, and produces deterministic HMAC-SHA-256 keyword tokens. A FastAPI service stores only ciphertext envelopes, token-to-entry mappings, and operational metadata. The server resolves exact keyword queries by equality over tokens and returns matching ciphertext for local authenticated decryption. The system includes registration and session handling, journal CRUD, re-indexing, token-only search, a transparency view, a threat model, and a security laboratory that demonstrates tamper rejection, wrong-key rejection, nonce/tag failures, equality leakage, and the data visible after server compromise. Automated tests and benchmarks evaluate correctness and scalability. Results show sub-millisecond cryptographic primitives apart from deliberately expensive Argon2id and indexed token lookup that remains fast at 10,000 entries; however, index storage grows with total keyword occurrences. The design honestly exposes equality, search-pattern, access-pattern, size, and timing leakage and does not claim protection against a malicious browser, password compromise, traffic analysis, or snapshot-differencing attacks."
    )
    heading(doc, "Keywords", 2)
    doc.add_paragraph("searchable symmetric encryption; client-side encryption; AES-GCM; HMAC; Argon2id; HKDF; encrypted database; cloud privacy; leakage")

    heading(doc, "Table of contents")
    toc = [
        "1. Introduction and objectives", "2. Background and literature", "3. Requirements and threat model",
        "4. System architecture", "5. Cryptographic construction", "6. Data model and API",
        "7. Client implementation", "8. Server implementation", "9. Security analysis",
        "10. Testing and experiments", "11. Performance evaluation", "12. Deployment and operations",
        "13. Ethics, limitations, and future work", "14. Project management and demonstration",
        "15. Conclusion", "References", "Appendices"
    ]
    add_numbered(doc, [x.split(". ", 1)[1] if ". " in x else x for x in toc], compact=True)
    new_page(doc)

    heading(doc, "1. Introduction and objectives")
    doc.add_paragraph(
        "Cloud journals are convenient but concentrate sensitive prose and search activity at the service provider. Ordinary database encryption protects files at rest while the application still receives plaintext. CipherJournal instead places encryption and token generation at the browser boundary. The research question is: can an educational full-stack application provide useful exact-keyword search while keeping both entries and raw queries hidden from an honest-but-curious storage server?"
    )
    heading(doc, "1.1 Objectives", 2)
    add_bullets(doc, [
        "Encrypt journal content locally before it crosses the network.",
        "Search by exact normalized keyword using opaque deterministic tokens.",
        "Keep content and search keys in volatile browser memory only.",
        "Authenticate ciphertext, metadata, and entry identity so tampering fails closed.",
        "Expose leakage and failure modes through an educational security laboratory.",
        "Deliver a testable full-stack system with containers, migration scripts, documentation, benchmarks, report, defense deck, and viva preparation."
    ])
    heading(doc, "1.2 Contributions", 2)
    doc.add_paragraph(
        "The project contributes an implementation-focused bridge between SSE concepts and web engineering. Its distinctive element is not a new cryptographic primitive; it is a transparent composition of standard primitives, an index protocol that can be inspected end to end, and an interface that makes unavoidable leakage visible rather than hiding it behind generic ‘zero knowledge’ language."
    )
    heading(doc, "1.3 Boundaries", 2)
    add_bullets(doc, [
        "Single-user exact keyword queries; no ranking, fuzzy search, stemming, phrase search, or Boolean conjunction protocol.",
        "The server is assumed to execute the documented API correctly for the core confidentiality analysis. A malicious server can omit, replay, or reorder records unless stronger verifiable-search machinery is added.",
        "The browser, password entry path, and delivered JavaScript are trusted. Compromise of these endpoints defeats client-side secrecy.",
        "Tokens intentionally reveal repeat equality. Network observers may infer traffic timing and response sizes even over TLS."
    ])

    heading(doc, "2. Background and literature")
    doc.add_paragraph(
        "Song, Wagner, and Perrig introduced practical techniques for searching encrypted data, establishing that limited search can coexist with encrypted storage. Curtmola, Garay, Kamara, and Ostrovsky later formalized searchable symmetric encryption (SSE) definitions and efficient constructions. Modern dynamic SSE research provides stronger leakage profiles and update guarantees, but the final-year-project brief asks for a deterministic token index. CipherJournal therefore implements that deliberately simple construction and describes its leakage precisely."
    )
    add_table(doc, ["Source", "Concept used", "CipherJournal interpretation"], [
        ["Song, Wagner & Perrig (2000)", "Practical search over encrypted data", "Motivates encrypted query processing"],
        ["Curtmola et al. (2006)", "SSE definitions and efficient indexes", "Frames the index and leakage discussion"],
        ["NIST SP 800-38D", "GCM authenticated encryption", "AES-256-GCM envelope with AAD"],
        ["RFC 9106", "Argon2id password hashing/KDF", "Browser-side master-secret derivation"],
        ["RFC 5869", "HKDF extract-and-expand", "Purpose-separated encryption/search/verifier material"],
        ["RFC 2104", "HMAC construction", "Deterministic HMAC-SHA-256 search tokens"],
    ])
    doc.add_paragraph(
        "Standards are composed conservatively: Argon2id makes password guessing expensive; HKDF assigns independent purposes to derived keying material; AES-GCM provides confidentiality and integrity for entries; HMAC supplies pseudorandom equality tokens. None of these primitives alone eliminates protocol leakage."
    )
    heading(doc, "3. Requirements and threat model")
    heading(doc, "3.1 Functional requirements", 2)
    add_table(doc, ["ID", "Requirement", "Implemented evidence"], [
        ["FR-01", "Register, log in, and log out", "Argon2-derived verifier, server-side session digest, HttpOnly cookie, CSRF"],
        ["FR-02", "Create, read, update, delete entries", "Encrypted CRUD endpoints and local decryption"],
        ["FR-03", "Search encrypted entries", "HMAC token submission and index equality lookup"],
        ["FR-04", "Rebuild encrypted index", "Transactional token replacement endpoint"],
        ["FR-05", "Demonstrate attacks and failures", "Security laboratory with real Web Crypto operations"],
        ["FR-06", "Explain server-visible data", "Transparency, threat model, compromise inspection"],
        ["FR-07", "Reproduce evaluation", "Pytest, Vitest, benchmark JSON/CSV/charts"],
    ])
    heading(doc, "3.2 Security objectives", 2)
    add_bullets(doc, [
        "Content confidentiality against database theft and an honest-but-curious storage service.",
        "Query privacy at the raw-string level: the server receives a 256-bit token, not the typed keyword.",
        "Integrity and authenticity of encrypted entries through AES-GCM tag verification.",
        "Purpose separation so the same derived bits are not reused for encryption, tokens, and authentication verification.",
        "Fail-closed decryption: modified ciphertext, nonce, tag, associated data, or key produces no partial plaintext."
    ])
    heading(doc, "3.3 Adversaries", 2)
    add_table(doc, ["Adversary", "Capabilities", "Expected protection"], [
        ["Database thief", "Reads all stored tables", "Cannot directly recover plaintext or keyword strings"],
        ["Curious operator", "Observes API payloads, token repetitions, result identifiers", "Sees ciphertext/tokens but learns equality and access patterns"],
        ["Active storage attacker", "Modifies ciphertext/nonce/metadata", "AES-GCM authentication rejects decryption"],
        ["Password attacker", "Obtains account salt/verifier material", "Argon2id raises guessing cost; weak passwords remain vulnerable"],
        ["Malicious client/XSS", "Reads page memory and keystrokes", "Out of scope; can capture keys and plaintext"],
        ["Traffic analyst", "Observes timing and sizes", "TLS hides contents but not all metadata"],
    ])
    heading(doc, "3.4 Leakage function", 2)
    doc.add_paragraph(
        "For an entry collection D and query sequence Q, the prototype leaks approximate ciphertext lengths, entry identifiers, update times, per-entry token counts, token equality, repeated-query equality, and the access set returned for each token. An authenticated operator can additionally inspect the same server-side view through the research endpoint. This is an intentional teaching feature, not an administrative back door to plaintext."
    )

    heading(doc, "4. System architecture")
    add_image(doc, "docs/screenshots/landing.png", "Figure 1. CipherJournal landing page and trust-boundary message.", 6.7)
    heading(doc, "4.1 Components", 2)
    add_table(doc, ["Layer", "Technology", "Responsibilities"], [
        ["Browser client", "React 19, TypeScript, Web Crypto, hash-wasm", "KDF, key separation, encryption, tokenization, decryption, UI"],
        ["API", "FastAPI, Pydantic, SQLAlchemy", "Sessions, authorization, validation, CRUD, token lookup, metrics"],
        ["Database", "SQLite local / PostgreSQL deployment", "Ciphertext envelopes, token index, audit metadata"],
        ["Delivery", "Vite, Nginx, Docker Compose, Render blueprint", "Build, static hosting, reverse-origin configuration"],
        ["Evaluation", "Pytest, Vitest, benchmark script", "Correctness, failure modes, performance and storage growth"],
    ])
    heading(doc, "4.2 Trust boundaries", 2)
    doc.add_paragraph(
        "Plaintext is allowed inside the authenticated browser tab while a user edits or views an entry. It must be encrypted before the API call. The network and server are treated as untrusted for content confidentiality. Keys are represented as non-exportable Web Crypto CryptoKey objects and retained in React context only; a refresh or logout clears the session key state. The database persists neither the master password nor the encryption/search keys."
    )
    heading(doc, "4.3 End-to-end write flow", 2)
    add_numbered(doc, [
        "Normalize and tokenize the journal entry locally using Unicode NFKC, lowercasing, and an alphanumeric word rule.",
        "Generate deterministic HMAC-SHA-256 tokens for unique keywords.",
        "Create a fresh 96-bit AES-GCM nonce and bind the entry identifier/version context as associated data.",
        "Encrypt the JSON entry payload and submit ciphertext, nonce, algorithm/key versions, and token list over TLS; AAD is reconstructed from the protocol constant and entry ID.",
        "Validate lengths and encodings, authorize the owner, and atomically persist the encrypted record and index rows."
    ])
    heading(doc, "4.4 End-to-end search flow", 2)
    add_numbered(doc, [
        "Normalize the typed keyword locally.",
        "Compute token t = HMAC-SHA-256(Ksearch, normalized_keyword).",
        "Send only t to POST /api/search.",
        "The server performs an equality lookup in search_index and returns matching ciphertext envelopes.",
        "The browser authenticates/decrypts each result and displays only successful plaintext."
    ])
    heading(doc, "5. Cryptographic construction")
    heading(doc, "5.1 Password derivation and key separation", 2)
    doc.add_paragraph(
        "Registration creates a random 16-byte account salt in the browser. Argon2id derives 32 bytes from the user password using 64 MiB of memory, three iterations, and one lane in the configured production profile. HKDF-SHA-256 then derives independent key material under fixed UTF-8 purpose labels. The server receives only a derived verifier value and hashes it again with Argon2 for storage; it never receives the original password."
    )
    add_code(doc, "master = Argon2id(password, account_salt, m=64 MiB, t=3, p=1, out=32)\nKenc   = HKDF-SHA256(master, salt=account_salt, info=\"cipherjournal/v1/entry-encryption\")\nKsearch= HKDF-SHA256(master, salt=account_salt, info=\"cipherjournal/v1/search-token\")\nverifier = HKDF-SHA256(master, salt=account_salt, info=\"cipherjournal/v1/authentication-verifier\")")
    heading(doc, "5.2 Entry encryption", 2)
    doc.add_paragraph(
        "Each entry is serialized as UTF-8 JSON and encrypted with AES-256-GCM. A new 12-byte nonce is produced with crypto.getRandomValues for every encryption. The AAD binds the protocol version and stable entry identity. The Web Crypto API returns ciphertext with the 128-bit authentication tag appended. Nonce uniqueness under a fixed key is essential; nonce reuse would undermine GCM confidentiality and authenticity."
    )
    add_code(doc, "AAD = UTF8(\"cipherjournal|entry|v1|\" || entry_id)\nnonce <- Random(96 bits)\nC || tag = AES-256-GCM.Encrypt(Kenc, nonce, UTF8(entry_json), AAD)\nstore = {entry_id, ciphertext: Base64(C||tag), nonce: Base64(nonce), algorithm, crypto_version, key_version}")
    heading(doc, "5.3 Deterministic search token", 2)
    doc.add_paragraph(
        "A keyword is normalized with Unicode NFKC and lowercased. The token is the full 32-byte HMAC-SHA-256 output represented as 64 lowercase hexadecimal characters. Identical normalized words under one account key produce identical tokens, enabling an ordinary indexed equality lookup. Different users obtain unrelated tokens because their master secrets and salts differ."
    )
    add_code(doc, "w = lower(NFKC(keyword)).trim()\nt = Hex(HMAC-SHA-256(Ksearch, UTF8(w)))\nserver_query(t) -> matching encrypted entry envelopes")
    heading(doc, "5.4 Normalization implications", 2)
    doc.add_paragraph(
        "Normalization improves usability but defines the protocol’s equality relation. For example, compatibility-equivalent Unicode forms intentionally collide after NFKC. Tokenization keeps letters and numbers, removes punctuation boundaries, de-duplicates keywords per entry, and does not apply linguistic stemming. This produces exact rather than semantic search. A production internationalization review would define locale behavior and version the normalization algorithm so older indexes remain interpretable."
    )
    heading(doc, "5.5 Authentication and sessions", 2)
    doc.add_paragraph(
        "The backend creates a cryptographically random session token, stores only its SHA-256 digest, and sends the raw value in an HttpOnly cookie. State-changing requests require a CSRF token tied to the session. Cookie Secure/SameSite settings are environment-controlled. Rate limits protect bootstrap and login routes. Security headers restrict framing, MIME sniffing, and referrer disclosure; production should add a deployment-specific Content Security Policy after static asset hosts are fixed."
    )

    heading(doc, "6. Data model and API")
    add_table(doc, ["Table", "Key fields", "Plaintext status"], [
        ["users", "id, email, kdf_salt, KDF parameters, auth_verifier_hash, key_version, created_at", "Email and KDF metadata; no journal content"],
        ["sessions", "token_hash, csrf_hash, user_id, user_agent_hash, expiry/revocation", "Authentication metadata only"],
        ["journal_entries", "id, user_id, ciphertext, nonce, algorithm, crypto/key versions, byte count, timestamps", "Content is encrypted; AAD is deterministically reconstructed"],
        ["search_index", "user_id, token, entry_id", "Opaque deterministic token; equality leaks"],
        ["search_observations", "token, result count/fingerprint, server time, timestamp", "Research telemetry; reveals query repetition"],
        ["audit_events", "user_id, action, subject_id, timestamp", "Operational metadata; no decrypted entry"],
    ])
    heading(doc, "6.1 Endpoint summary", 2)
    add_table(doc, ["Method and path", "Purpose", "Important protections"], [
        ["POST /api/auth/bootstrap", "Return salt and Argon2 parameters", "Rate limit; generic login mode"],
        ["POST /api/auth/register", "Create account from verifier", "Validation; server-side Argon2 hash"],
        ["POST /api/auth/login", "Verify derived verifier; issue session", "Rate limit; constant-time verify library"],
        ["GET /api/auth/session", "Restore authenticated metadata", "HttpOnly session cookie"],
        ["POST /api/journal", "Create encrypted entry and index", "Owner session, CSRF, transaction"],
        ["PUT/DELETE /api/journal/{id}", "Update/delete owner record", "Owner check, CSRF, atomic index change"],
        ["POST /api/search", "Token equality search", "64-hex validation, owner scoping"],
        ["POST /api/journal/rebuild-index", "Replace index tokens", "Owner session, CSRF, transaction"],
        ["GET /api/security/compromise-view", "Show server-visible material", "Authenticated owner-only research endpoint"],
    ])
    heading(doc, "6.2 Transactional consistency", 2)
    doc.add_paragraph(
        "Entry mutations and token-index mutations share one database transaction. Update deletes the old owner-scoped index rows and inserts the supplied replacement set before commit. Delete cascades or explicitly removes index rows. This prevents common states where ciphertext and tokens disagree after a partial request. Unique constraints avoid duplicate token/entry pairs."
    )
    new_page(doc)

    heading(doc, "7. Client implementation")
    add_image(doc, "docs/screenshots/encrypted-search.png", "Figure 2. A real token-only search returning locally decrypted ciphertext.", 6.7)
    heading(doc, "7.1 User interface", 2)
    doc.add_paragraph(
        "The interface separates operational tasks from explanation. Journal screens provide encrypted CRUD. Encrypted Search shows the exact token sent, a six-stage protocol trace, server and end-to-end timings, and authenticated results. Crypto Details documents active parameters. Security Lab executes experiments. Threat Model distinguishes protected assets from leakage and non-goals. Responsive navigation supports narrow screens without hiding security information."
    )
    heading(doc, "7.2 Volatile key lifecycle", 2)
    add_bullets(doc, [
        "Keys are created after successful registration/login from the password and account salt.",
        "AES and HMAC CryptoKey objects are non-exportable and held in application memory.",
        "The API session may persist across refresh, but decryption keys do not; the user must unlock again.",
        "Logout clears key references before ending the server session.",
        "No plaintext entries, passwords, or keys are written to localStorage, IndexedDB, or URL parameters."
    ])
    heading(doc, "7.3 Error handling", 2)
    doc.add_paragraph(
        "Authentication failure, network failure, and cryptographic authentication failure are presented separately. A bad AES-GCM tag never falls back to unauthenticated decoding. Invalid token or envelope formats are rejected before API/database processing. The client treats every ciphertext result as untrusted until Web Crypto resolves decryption successfully."
    )

    heading(doc, "8. Server implementation")
    heading(doc, "8.1 FastAPI application", 2)
    doc.add_paragraph(
        "FastAPI routers isolate authentication, journal, search, and research endpoints. Pydantic schemas constrain Base64/hex payload shapes and maximum sizes. SQLAlchemy maps SQLite and PostgreSQL consistently. The application config normalizes hosted PostgreSQL URLs to the psycopg driver, initializes tables for local development, and supplies Alembic migrations for controlled environments."
    )
    heading(doc, "8.2 Authorization model", 2)
    doc.add_paragraph(
        "Every journal and search operation derives owner identity from the server session; the client cannot select an arbitrary owner ID. Queries join or filter through owner-scoped rows. Entry reads, updates, and deletes return not found when the target is outside the account, reducing enumeration feedback."
    )
    heading(doc, "8.3 Defensive controls", 2)
    add_bullets(doc, [
        "Maximum request size and field-level validation before persistence.",
        "Argon2 server hashing of the client-derived verifier to avoid storing a replayable raw verifier.",
        "Session-token digests in the database and bounded session expiry.",
        "CSRF token for state-changing cookie-authenticated routes.",
        "CORS allow-list, secure-cookie controls, rate limiting, audit events, and security response headers.",
        "Parameterized ORM queries and relational constraints; no plaintext logging path."
    ])

    heading(doc, "9. Security analysis")
    add_image(doc, "docs/screenshots/security-lab.png", "Figure 3. Security laboratory executing real client-side experiments.", 6.7)
    heading(doc, "9.1 What database compromise reveals", 2)
    add_table(doc, ["Visible", "Why visible", "Security consequence"], [
        ["Ciphertext and 96-bit nonce", "Needed for storage/decryption", "Length and update metadata remain observable"],
        ["Entry identifier and timestamps", "CRUD and synchronization", "Record linkage and activity timing"],
        ["Deterministic token", "Index lookup key", "Same keyword under one key is linkable"],
        ["Token-to-entry mapping", "Search index", "Access sets and co-occurrence structure"],
        ["Query repetition and match count", "Observed searches / response", "Frequency analysis and behavioral inference"],
        ["No password, Kenc, Ksearch, or journal plaintext", "Client-side key boundary", "Direct content recovery is not available from DB alone"],
    ])
    heading(doc, "9.2 Integrity experiments", 2)
    doc.add_paragraph(
        "The laboratory encrypts a synthetic in-memory record, then independently changes ciphertext bytes, uses a wrong key, changes the nonce, and changes the tag. Each operation is passed to the same AES-GCM decryption path used for journal results. All four must raise an authentication error and yield no partial plaintext. Tests assert these outcomes at the crypto-service level."
    )
    heading(doc, "9.3 Equality and frequency leakage", 2)
    doc.add_paragraph(
        "HMAC prevents an attacker without Ksearch from directly computing arbitrary tokens, but determinism exposes equality. If an attacker learns or can force a known keyword-token pair, that token is recognizable in the index and query stream. Entry co-occurrence, document frequency, query repetition, and auxiliary language statistics can support inference. Padding, batching, ORAM, private information retrieval, forward-private dynamic SSE, or trusted execution could reduce selected leakage at significant complexity and cost."
    )
    heading(doc, "9.4 Residual risks", 2)
    add_bullets(doc, [
        "A weak password can be guessed offline if sufficient verifier material is stolen; Argon2id slows but cannot prevent this.",
        "An XSS flaw or malicious dependency can steal plaintext and key use from the browser. Dependency pinning, CSP, SRI where applicable, and code review are essential.",
        "A malicious server can suppress or replay encrypted records. The current prototype authenticates each envelope but does not provide freshness, append-only transparency, or complete-result proofs.",
        "Deletion is logical at the application/database level; backups and provider snapshots can retain old ciphertext and index states.",
        "Metadata such as email, timestamps, sizes, result counts, and IP-level traffic remains outside content encryption.",
    ])
    heading(doc, "9.5 Security claim", 2)
    doc.add_paragraph(
        "CipherJournal should be described as a client-side encrypted journal with deterministic SSE-style exact-keyword tokens under a documented leakage profile. It should not be marketed as zero knowledge, fully searchable encryption, anonymous storage, post-quantum encryption, or protection against a compromised browser."
    )
    new_page(doc)

    heading(doc, "10. Testing and experiments")
    heading(doc, "10.1 Automated correctness", 2)
    add_table(doc, ["Suite", "Coverage", "Observed result"], [
        ["Backend Pytest", "Authentication, CSRF, encrypted CRUD, owner isolation, search, index rebuild, validation", "8 tests passed"],
        ["Frontend Vitest", "Normalization, deterministic/different-key tokens, AES-GCM round trip, tamper/wrong-key/nonce/tag rejection", "8 tests passed"],
        ["Production build", "TypeScript compilation and Vite optimization", "Build completed"],
        ["Dependency audit", "Python and npm known vulnerability scan", "0 known findings at verification time"],
        ["Browser workflow", "Register/login, create encrypted entry, token-only search, local decrypt, lab experiments", "Completed without console errors"],
    ])
    heading(doc, "10.2 Manual security experiment procedure", 2)
    add_numbered(doc, [
        "Create a journal entry containing a known keyword such as security.",
        "Open Encrypted Search and observe that the request value is a 64-hex token, not the raw keyword.",
        "Confirm the result decrypts only after it returns to the browser.",
        "Run the four integrity experiments and confirm each outcome is EXPECTED.",
        "Run equality leakage with differently formatted equivalent input and observe the same normalized token.",
        "Inspect server-visible data and confirm it contains ciphertext, nonces, identifiers, sizes, and token prefixes but no journal prose."
    ])
    heading(doc, "10.3 Reproducibility commands", 2)
    add_code(doc, "cd backend\npython -m pytest -q\n\ncd ../frontend\nnpm ci\nnpm test -- --run\nnpm run build\n\ncd ../research/benchmarks\npython benchmark.py")

    new_page(doc)
    heading(doc, "11. Performance evaluation")
    env = data.get("environment", {})
    doc.add_paragraph(
        f"Benchmarks were executed on {env.get('platform', 'the documented local system')} with Python {env.get('python', '3.12')} and SQLite {env.get('sqlite', '3.x')}. Timings use repeated high-resolution measurements after setup. They are implementation measurements, not universal cryptographic performance guarantees."
    )
    primitive = data["microbenchmarks"]
    add_table(doc, ["Operation", "Median", "p95", "Interpretation"], [
        ["Argon2id (64 MiB, t=3)", f"{primitive['argon2id_64mib_3_iterations_ms']['median']:.2f} ms", f"{primitive['argon2id_64mib_3_iterations_ms']['p95']:.2f} ms", "Deliberately expensive at unlock"],
        ["AES-GCM encrypt, 2 KiB", f"{primitive['aes_256_gcm_encrypt_2kib_ms']['median']:.4f} ms", f"{primitive['aes_256_gcm_encrypt_2kib_ms']['p95']:.4f} ms", "Negligible relative to UI/network"],
        ["AES-GCM decrypt, 2 KiB", f"{primitive['aes_256_gcm_decrypt_2kib_ms']['median']:.4f} ms", f"{primitive['aes_256_gcm_decrypt_2kib_ms']['p95']:.4f} ms", "Fast authenticated display"],
        ["HMAC-SHA-256 token", f"{primitive['hmac_sha256_token_ms']['median']:.4f} ms", f"{primitive['hmac_sha256_token_ms']['p95']:.4f} ms", "Cheap exact-token generation"],
    ])
    scales = data["datasets"]
    rows = []
    for x in scales:
        rows.append([
            f"{x['entries']:,}", f"{x['index_rows']:,}", f"{x['index_build_ms']:.1f}",
            f"{x['plaintext_scan_median_ms']:.4f}", f"{x['encrypted_index_lookup_median_ms']:.4f}", f"{x['index_bytes']/1024/1024:.2f} MiB"
        ])
    add_table(doc, ["Entries", "Index rows", "Build ms", "Plain scan ms", "Token lookup ms", "Index size"], rows)
    add_image(doc, "research/results/search_latency.png", "Figure 4. Median plaintext scan versus indexed encrypted-token lookup by dataset size.", 6.2)
    add_image(doc, "research/results/index_storage.png", "Figure 5. Search-index storage growth with entry count and keyword occurrences.", 6.2)
    heading(doc, "11.1 Interpretation", 2)
    doc.add_paragraph(
        "The indexed equality lookup remains below one millisecond at the largest tested scale, while the illustrative Python plaintext scan grows with entry count. These workloads are not semantically equivalent security mechanisms: the scan reads plaintext in-process, whereas the token index reveals equality structure and consumes substantial storage. The 10,000-entry dataset generated 200,000 index rows and approximately 52 MiB of SQLite index/database storage. Build time rises because every token occurrence becomes a relational row. The result supports usability for a student prototype but also motivates batching, compressed posting lists, and purpose-built SSE indexes for larger deployments."
    )
    heading(doc, "11.2 Validity limitations", 2)
    add_bullets(doc, [
        "Local SQLite results do not predict hosted PostgreSQL network latency.",
        "Synthetic fixed-size records and keyword distributions may differ from real journals.",
        "Browser Web Crypto and Python cryptography implementations have different overheads.",
        "Warm caches, OS scheduling, CPU power state, and background activity influence microbenchmarks.",
        "Index size includes SQLite page and B-tree overhead; another database format will differ."
    ])
    heading(doc, "12. Deployment and operations")
    heading(doc, "12.1 Local container deployment", 2)
    add_code(doc, "copy .env.example .env\ndocker compose up --build\n# Frontend: http://localhost:3000\n# API docs: http://localhost:8000/api/docs")
    doc.add_paragraph(
        "Docker Compose provisions PostgreSQL, the FastAPI service, and an Nginx-hosted frontend. A health check gates API startup on the database. The frontend API origin and backend CORS origin are environment-specific. Secret values must be changed before any public deployment."
    )
    heading(doc, "12.2 Hosted deployment", 2)
    doc.add_paragraph(
        "The Render blueprint defines a managed PostgreSQL database, backend web service, and static frontend. Public deployment still requires the team’s cloud account, generated secret, DNS/TLS confirmation, environment settings, database migration, and smoke test. No public URL is claimed by this report because those credentials and ownership decisions were not supplied."
    )
    heading(doc, "12.3 Production checklist", 2)
    add_bullets(doc, [
        "Serve all origins over HTTPS; enable Secure cookies and select SameSite according to actual site topology.",
        "Generate a high-entropy application secret and rotate it through the platform’s secret manager.",
        "Run Alembic migrations as a release step; do not depend on development auto-create.",
        "Apply database backup, retention, deletion, and restore policies that acknowledge ciphertext snapshots.",
        "Set strict CORS and Content Security Policy values for the exact production origins.",
        "Monitor rate-limit events, failed logins, elevated error rates, and database growth without logging plaintext.",
        "Repeat dependency audits and browser tests after every deployment."
    ])

    heading(doc, "13. Ethics, limitations, and future work")
    heading(doc, "13.1 Ethical presentation", 2)
    doc.add_paragraph(
        "Privacy software can create harmful confidence if its boundaries are vague. The application therefore presents the server-visible view and leakage before claiming benefit. Demonstrations should use synthetic journal text. Real participant data requires consent, minimization, a retention plan, and institutional review where applicable. The team should avoid staging password-cracking experiments against people or external systems."
    )
    new_page(doc)
    heading(doc, "13.2 Priority future work", 2)
    add_table(doc, ["Priority", "Improvement", "Reason"], [
        ["P0", "Content Security Policy, supply-chain controls, independent security review", "Browser compromise is the dominant practical risk"],
        ["P0", "Key recovery or explicit unrecoverability policy", "Forgotten passwords currently imply data loss"],
        ["P1", "Forward-private dynamic SSE", "Reduce linkage between updates and prior searches"],
        ["P1", "Verifiable freshness/completeness", "Detect malicious omission or replay"],
        ["P1", "Padding and batched queries", "Reduce size, timing, and frequency signals"],
        ["P2", "Encrypted sharing with public-key envelopes", "Support multi-user collaboration safely"],
        ["P2", "Search-language versioning and migration", "Evolve normalization without silently losing matches"],
        ["P2", "Compressed postings / dedicated index", "Improve index storage and rebuild time"],
    ])

    heading(doc, "14. Project management and demonstration")
    heading(doc, "14.1 Suggested three-member ownership", 2)
    add_table(doc, ["Member", "Primary responsibility", "Defense responsibility"], [
        ["Member 1", "Client cryptography, normalization, key lifecycle, frontend tests", "Explain cryptographic flow and live encrypted search"],
        ["Member 2", "Backend, database, API security, containers, deployment", "Explain server-visible state, authorization, deployment"],
        ["Member 3", "Threat analysis, experiments, benchmarks, report and presentation integration", "Run attack lab, interpret leakage and measurements"],
    ])
    heading(doc, "14.2 Ten-minute live demonstration", 2)
    add_numbered(doc, [
        "Open the landing page and state the trust boundary in one sentence.",
        "Register or log in; explain that the password and content key do not go to the server.",
        "Create an entry and show the network request or server compromise view contains only an encrypted envelope and tokens.",
        "Search for one keyword; point to the HMAC token and protocol trace; open the locally decrypted match.",
        "Run tamper and wrong-key experiments; explain AES-GCM authentication.",
        "Run equality leakage; state what repeated tokens expose.",
        "Show benchmark charts and close with the exact security claim and future work."
    ])
    heading(doc, "14.3 Contingency plan", 2)
    doc.add_paragraph(
        "Keep a local Docker or two-process development environment, the three verified screenshots, benchmark charts, and a pre-created synthetic account. If the public host or network fails, demonstrate locally. If the live database is empty, use the screenshots and explain the protocol from the token trace. If browser cryptography fails on an unsupported environment, show the automated test output and recorded screenshots; never replace a failed experiment with a false success claim."
    )

    heading(doc, "15. Conclusion")
    doc.add_paragraph(
        "CipherJournal demonstrates that a useful secure-journal workflow can keep journal plaintext and raw keywords outside the cloud service while supporting exact keyword search. The implemented composition—Argon2id, HKDF-SHA-256, AES-256-GCM, and HMAC-SHA-256—uses established primitives and clear purpose separation. Automated tests confirm authenticated-encryption failure behavior, and real benchmarks show that token lookup is fast at the tested scale while index storage and rebuild time grow with keyword occurrences. The central research result is a trade-off, not magic: confidentiality improves, but deterministic tokens and ordinary access still leak equality, repetition, access sets, size, and timing. By making that leakage observable and measurable, the project supports an honest defense and a concrete path toward stronger searchable-encryption designs."
    )
    heading(doc, "References")
    refs = [
        "[1] D. X. Song, D. Wagner, and A. Perrig, “Practical Techniques for Searches on Encrypted Data,” IEEE Symposium on Security and Privacy, 2000. https://people.eecs.berkeley.edu/~dawnsong/papers/se.pdf",
        "[2] R. Curtmola, J. Garay, S. Kamara, and R. Ostrovsky, “Searchable Symmetric Encryption: Improved Definitions and Efficient Constructions,” ACM CCS, 2006. https://eprint.iacr.org/2006/210",
        "[3] M. Dworkin, “Recommendation for Block Cipher Modes of Operation: Galois/Counter Mode (GCM) and GMAC,” NIST SP 800-38D, 2007. https://doi.org/10.6028/NIST.SP.800-38D",
        "[4] A. Biryukov, D. Dinu, D. Khovratovich, and S. Josefsson, “Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications,” RFC 9106, 2021. https://www.rfc-editor.org/rfc/rfc9106",
        "[5] H. Krawczyk and P. Eronen, “HMAC-based Extract-and-Expand Key Derivation Function (HKDF),” RFC 5869, 2010. https://www.rfc-editor.org/rfc/rfc5869",
        "[6] H. Krawczyk, M. Bellare, and R. Canetti, “HMAC: Keyed-Hashing for Message Authentication,” RFC 2104, 1997. https://www.rfc-editor.org/rfc/rfc2104",
        "[7] W3C, “Web Cryptography Level 2,” Candidate Recommendation Draft. https://www.w3.org/TR/WebCryptoAPI/",
        "[8] OWASP Foundation, “Cryptographic Storage Cheat Sheet.” https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html",
        "[9] FastAPI documentation. https://fastapi.tiangolo.com/",
        "[10] SQLAlchemy documentation. https://docs.sqlalchemy.org/",
        "[11] React documentation. https://react.dev/",
    ]
    for ref in refs:
        p = doc.add_paragraph(ref)
        p.paragraph_format.first_line_indent = Inches(-0.28)
        p.paragraph_format.left_indent = Inches(0.28)
        p.paragraph_format.space_after = Pt(7)

    heading(doc, "Appendix A — Repository map")
    add_code(doc, "backend/                 FastAPI application, models, migration, tests\nfrontend/                React/TypeScript application and crypto tests\nresearch/benchmarks/     Reproducible performance harness\nresearch/results/        JSON, CSV, and generated charts\ndocs/diagrams/           Mermaid architecture and protocol diagrams\ndocs/screenshots/        Verified browser screenshots\ndocs/viva/               45-question defense bank and role plan\ndocs/report/             Editable DOCX and submission PDF\ndocs/presentation/       Defense deck and speaker notes\ndeployment/              Render blueprint and deployment guide")

    heading(doc, "Appendix B — Acceptance evidence")
    add_table(doc, ["Acceptance item", "Evidence location"], [
        ["Working full-stack source", "backend/, frontend/, Dockerfile, docker-compose.yml"],
        ["Searchable encryption", "frontend/src/crypto/, backend/app/api/search.py, search_index model"],
        ["Authentication and authorization", "backend/app/api/auth.py and owner-scoped services"],
        ["Attack and failure experiments", "frontend/src/pages/SecurityLab.tsx"],
        ["Benchmark evidence", "research/results/benchmark_results.json and CSV"],
        ["Architecture diagrams", "docs/diagrams/architecture.md"],
        ["Viva preparation", "docs/viva/viva-questions.md"],
        ["Deployment instructions", "deployment/README.md and deployment/render.yaml"],
    ])

    heading(doc, "Appendix C — Submission customization")
    add_bullets(doc, [
        "Replace cover placeholders with official names, registration numbers, supervisor, department, and university.",
        "Add the final GitHub repository URL and live deployment URL only after they exist and have been smoke-tested.",
        "Update the date and university-specific declaration/approval pages if required.",
        "Regenerate the table of contents in Microsoft Word if automatic page-number fields are required by the institution.",
        "Retain the leakage statement and do not weaken the documented limitations for presentation purposes."
    ])

    path = OUT / "CipherJournal_Technical_Report.docx"
    doc.save(path)
    return path


if __name__ == "__main__":
    print(build())
