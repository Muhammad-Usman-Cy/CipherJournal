import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { Presentation, PresentationFile } from "@oai/artifact-tool";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceDir = process.cwd();
const SKILL_DIR = "C:\\Users\\USMAN\\.codex\\plugins\\cache\\openai-primary-runtime\\presentations\\26.1118.11504\\skills\\presentations";
const RUNTIME_PYTHON = "C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1118-904-0_26.1118.904.0_x64__3k8sg7r9htsxt\\dependencies\\python\\python.exe";
const buildDir = path.join(workspaceDir, ".codex-presentation-build");
const outputDir = path.join(workspaceDir, "docs", "presentation");
const finalPptx = path.join(outputDir, "CipherJournal_Defense_Presentation.pptx");
const finalPdf = path.join(outputDir, "CipherJournal_Defense_Presentation.pdf");
const previewDir = path.join(buildDir, "previews");

const { finalizePresentation, applyPresentationChartFont } = await import(
  pathToFileURL(path.join(SKILL_DIR, "container_tools", "artifact_tool_utils.mjs")).href
);

const W = 1280;
const H = 720;
const FONT = "Arial";
const C = {
  bg: "#07131F",
  panel: "#0D1D2B",
  panel2: "#11283A",
  cyan: "#32D6E8",
  blue: "#6E86FF",
  green: "#4EE6A8",
  red: "#FF6685",
  amber: "#FFD166",
  white: "#F4F8FF",
  muted: "#9CB1C4",
  faint: "#1E3B51",
};

const presentation = Presentation.create({ slideSize: { width: W, height: H } });

async function readImage(rel) {
  const bytes = await fs.readFile(path.join(workspaceDir, rel));
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

function rect(slide, x, y, w, h, fill, radius = "rounded-xl", line = C.faint) {
  return slide.shapes.add({
    geometry: radius ? "roundRect" : "rect",
    position: { left: x, top: y, width: w, height: h },
    fill,
    line: { style: "solid", fill: line, width: line === "none" ? 0 : 1 },
    ...(radius ? { borderRadius: radius } : {}),
  });
}

function textBox(slide, text, x, y, w, h, size = 24, color = C.white, opts = {}) {
  const s = slide.shapes.add({
    geometry: "textbox",
    position: { left: x, top: y, width: w, height: h },
    fill: "none",
    line: { style: "solid", fill: "none", width: 0 },
  });
  s.text = text;
  s.text.style = {
    typeface: FONT,
    fontSize: `${size}pt`,
    color,
    bold: opts.bold ?? false,
    alignment: opts.align ?? "left",
    autoFit: "none",
  };
  return s;
}

function label(slide, text, x, y, w, color = C.cyan) {
  return textBox(slide, text.toUpperCase(), x, y, w, 26, 11, color, { bold: true });
}

function title(slide, text, subtitle = "") {
  textBox(slide, text, 72, 48, 1090, 68, 31, C.white, { bold: true });
  if (subtitle) textBox(slide, subtitle, 74, 112, 1080, 44, 15, C.muted);
  rect(slide, 72, 154, 72, 4, C.cyan, null, "none");
}

function footer(slide, n) {
  textBox(slide, "CipherJournal", 72, 684, 220, 20, 9, C.muted, { bold: true });
  textBox(slide, String(n).padStart(2, "0"), 1165, 684, 45, 20, 9, C.muted, { align: "right" });
}

function baseSlide(n, heading, sub = "") {
  const slide = presentation.slides.add();
  slide.background.fill = C.bg;
  title(slide, heading, sub);
  footer(slide, n);
  return slide;
}

function note(slide, script, sources = []) {
  slide.speakerNotes.text = [
    `Presenter script: ${script}`,
    ...(sources.length ? ["Sources:", ...sources] : []),
  ];
  slide.speakerNotes.setVisible(true);
}

function dotPoint(slide, x, y, accent, heading, body, width = 500) {
  rect(slide, x, y + 8, 12, 12, accent, "rounded-full", "none");
  textBox(slide, heading, x + 26, y, width - 26, 28, 16, C.white, { bold: true });
  textBox(slide, body, x + 26, y + 32, width - 26, 48, 12, C.muted);
}

function flowBox(slide, x, y, w, heading, body, accent = C.cyan) {
  rect(slide, x, y, w, 112, C.panel, "rounded-xl", C.faint);
  rect(slide, x, y, 5, 112, accent, null, "none");
  textBox(slide, heading, x + 20, y + 16, w - 34, 28, 15, C.white, { bold: true });
  textBox(slide, body, x + 20, y + 50, w - 34, 48, 11, C.muted);
}

function arrow(slide, x, y, w = 48) {
  const s = slide.shapes.add({
    geometry: "rightArrow",
    position: { left: x, top: y, width: w, height: 24 },
    fill: C.faint,
    line: { style: "solid", fill: "none", width: 0 },
  });
  return s;
}

// 1 — Cover
{
  const s = presentation.slides.add();
  s.background.fill = C.bg;
  label(s, "Final year project defense", 78, 70, 360);
  textBox(s, "Cipher", 76, 178, 330, 78, 54, C.white, { bold: true });
  textBox(s, "Journal", 319, 178, 380, 78, 54, C.cyan, { bold: true });
  textBox(s, "Privacy-Preserving Searchable Encryption\nfor Secure Cloud Journals", 80, 274, 690, 135, 30, C.white, { bold: true });
  textBox(s, "A working client-side encrypted journal with deterministic HMAC search tokens, measurable leakage, and a reproducible security lab.", 82, 430, 640, 92, 17, C.muted);
  rect(s, 842, 110, 300, 430, C.panel, "rounded-2xl", C.faint);
  textBox(s, "PLAINTEXT", 886, 154, 210, 28, 12, C.green, { bold: true, align: "center" });
  textBox(s, "browser", 886, 190, 210, 44, 25, C.white, { bold: true, align: "center" });
  arrow(s, 962, 257, 56);
  textBox(s, "AES-GCM + HMAC", 868, 300, 244, 34, 14, C.cyan, { bold: true, align: "center" });
  arrow(s, 962, 354, 56);
  textBox(s, "CIPHERTEXT", 886, 405, 210, 28, 12, C.blue, { bold: true, align: "center" });
  textBox(s, "untrusted cloud", 866, 442, 250, 44, 22, C.white, { bold: true, align: "center" });
  textBox(s, "Three-member team · 2026", 80, 646, 430, 28, 12, C.muted);
  note(s, "Open with the problem: ordinary cloud search requires the server to read either the documents or the queries. CipherJournal moves encryption and token generation to the browser.");
}

// 2 — Problem
{
  const s = baseSlide(2, "The cloud-search privacy gap", "Encryption at rest is not enough when the application still reads everything.");
  flowBox(s, 90, 224, 330, "Ordinary cloud journal", "The server receives plaintext entries and raw keywords.", C.red);
  flowBox(s, 475, 224, 330, "Database encryption", "Protects disks, but the application decrypts for every search.", C.amber);
  flowBox(s, 860, 224, 330, "CipherJournal", "The server compares opaque deterministic tokens and returns ciphertext.", C.green);
  arrow(s, 425, 268, 42); arrow(s, 810, 268, 42);
  textBox(s, "Research question", 90, 414, 280, 32, 15, C.cyan, { bold: true });
  textBox(s, "Can exact-keyword search remain useful while journal plaintext and raw queries stay outside the storage service?", 90, 456, 1020, 92, 27, C.white, { bold: true });
  note(s, "State that the project targets exact keyword search, not fuzzy, phrase, ranking, or semantic search. The goal is an honest implementation of a narrow but useful capability.", [
    "Song, Wagner & Perrig (2000): https://people.eecs.berkeley.edu/~dawnsong/papers/se.pdf",
    "Curtmola et al. (2006): https://eprint.iacr.org/2006/210",
  ]);
}

// 3 — Objectives
{
  const s = baseSlide(3, "Objectives and contribution", "A transparent implementation study—not a new cryptographic primitive.");
  dotPoint(s, 88, 210, C.cyan, "Confidential content", "Encrypt every journal entry in the browser before upload.", 500);
  dotPoint(s, 88, 320, C.blue, "Token-only search", "Submit one HMAC-SHA-256 token, never the typed keyword.", 500);
  dotPoint(s, 88, 430, C.green, "Authenticated failure", "Tampering, wrong key, nonce, or tag must yield no plaintext.", 500);
  dotPoint(s, 660, 210, C.amber, "Visible leakage", "Show equality, repetition, access sets, sizes, and timing.", 500);
  dotPoint(s, 660, 320, C.cyan, "Reproducible evidence", "Automated tests, benchmarks, screenshots, report, and viva bank.", 500);
  dotPoint(s, 660, 430, C.red, "Precise boundary", "No claim against a malicious browser, weak password, or traffic analysis.", 500);
  note(s, "Emphasize the contribution: a full-stack bridge from SSE theory to deployment, with a user interface that exposes leakage instead of hiding it behind a zero-knowledge claim.");
}

// 4 — Threat model
{
  const s = baseSlide(4, "Threat model and trust boundary", "The browser session is trusted; storage, network payloads, and database snapshots are not.");
  rect(s, 78, 205, 420, 380, C.panel, "rounded-2xl", C.green);
  label(s, "Trusted zone", 112, 232, 220, C.green);
  textBox(s, "Authenticated browser tab", 112, 275, 330, 68, 23, C.white, { bold: true });
  dotPoint(s, 112, 365, C.green, "Plaintext while editing", "Allowed only inside the current tab.", 340);
  dotPoint(s, 112, 460, C.green, "Non-exportable keys", "AES and HMAC CryptoKey objects stay in memory.", 340);
  rect(s, 566, 205, 636, 380, C.panel, "rounded-2xl", C.red);
  label(s, "Untrusted zone", 602, 232, 220, C.red);
  flowBox(s, 604, 292, 250, "Network/API", "TLS protects transit; payload remains encrypted.", C.cyan);
  flowBox(s, 906, 292, 250, "Database", "Ciphertext, nonces, identifiers, tokens, timestamps.", C.blue);
  flowBox(s, 755, 440, 250, "Curious operator", "Can link equality and observe result sets.", C.amber);
  note(s, "Explain the adversary hierarchy. Database theft should not directly recover content; active ciphertext changes should fail authentication. Browser compromise and malicious delivered JavaScript remain out of scope.");
}

// 5 — Architecture
{
  const s = baseSlide(5, "System architecture", "React encrypts; FastAPI authorizes; PostgreSQL stores ciphertext and tokens.");
  flowBox(s, 72, 230, 286, "Browser client", "React 19 · TypeScript\nWeb Crypto · Argon2id", C.cyan);
  arrow(s, 370, 270, 58);
  flowBox(s, 442, 230, 286, "FastAPI service", "Sessions · CSRF · validation\nowner-scoped CRUD and search", C.blue);
  arrow(s, 740, 270, 58);
  flowBox(s, 812, 230, 286, "PostgreSQL / SQLite", "Encrypted entries · search_index\naudit metadata", C.green);
  textBox(s, "What crosses the boundary", 72, 410, 380, 34, 17, C.white, { bold: true });
  rect(s, 72, 462, 1026, 110, C.panel2, "rounded-xl", C.faint);
  textBox(s, "WRITE", 102, 488, 90, 24, 11, C.green, { bold: true });
  textBox(s, "ciphertext · nonce · algorithm/key versions · token list", 198, 482, 780, 36, 18, C.white);
  textBox(s, "SEARCH", 102, 532, 90, 24, 11, C.cyan, { bold: true });
  textBox(s, "one 64-hex HMAC token → matching ciphertext envelopes", 198, 526, 820, 36, 18, C.white);
  note(s, "Walk left to right. The server still performs ordinary relational operations, but only over opaque tokens and account-scoped identifiers.");
}

// 6 — Key hierarchy
{
  const s = baseSlide(6, "Key hierarchy and purpose separation", "One password-derived master secret; three independently labeled purposes.");
  flowBox(s, 90, 220, 310, "Password + 16-byte salt", "User input and account bootstrap metadata.", C.amber);
  arrow(s, 415, 264, 54);
  flowBox(s, 486, 220, 310, "Argon2id master", "64 MiB · 3 iterations · 1 lane · 32 bytes", C.cyan);
  arrow(s, 810, 264, 54);
  flowBox(s, 880, 220, 310, "HKDF-SHA-256", "Extract-and-expand with fixed purpose labels.", C.blue);
  flowBox(s, 125, 440, 280, "Kenc", "AES-256-GCM entry encryption", C.green);
  flowBox(s, 500, 440, 280, "Ksearch", "HMAC-SHA-256 keyword tokens", C.cyan);
  flowBox(s, 875, 440, 280, "Verifier material", "Server authentication—hashed again at rest", C.blue);
  note(s, "Purpose separation prevents the same derived bits from being reused across encryption, search tokens, and login verification.", [
    "RFC 9106 Argon2id: https://www.rfc-editor.org/rfc/rfc9106",
    "RFC 5869 HKDF: https://www.rfc-editor.org/rfc/rfc5869",
  ]);
}

// 7 — Write protocol
{
  const s = baseSlide(7, "Encrypted write protocol", "Fresh nonce, authenticated metadata, and atomic index replacement.");
  const xs = [76, 314, 552, 790, 1028];
  const heads = ["1 · Normalize", "2 · Tokenize", "3 · Encrypt", "4 · Upload", "5 · Commit"];
  const bodies = ["NFKC + lowercase + word boundaries", "HMAC each unique keyword", "AES-GCM with fresh 96-bit nonce", "Ciphertext + nonce + tokens", "Entry and index in one transaction"];
  const accents = [C.cyan, C.blue, C.green, C.amber, C.cyan];
  xs.forEach((x, i) => {
    flowBox(s, x, 250, 190, heads[i], bodies[i], accents[i]);
    if (i < xs.length - 1) arrow(s, x + 194, 290, 40);
  });
  rect(s, 120, 448, 1040, 112, C.panel2, "rounded-xl", C.faint);
  label(s, "Authenticated envelope", 150, 470, 260, C.green);
  textBox(s, "{ entry_id, ciphertext || tag, nonce, algorithm, crypto_version, key_version }", 150, 506, 920, 36, 18, C.white, { bold: true });
  note(s, "Stress nonce uniqueness and the record-bound AAD, which both sides reconstruct from the protocol constant and entry ID. Updating an entry replaces ciphertext and token rows inside one transaction.", [
    "NIST SP 800-38D: https://doi.org/10.6028/NIST.SP.800-38D",
  ]);
}

// 8 — Search protocol
{
  const s = baseSlide(8, "Token-only exact keyword search", "The raw keyword exists only in the browser; the server receives deterministic equality evidence.");
  flowBox(s, 76, 230, 215, "Keyword", "security", C.green);
  arrow(s, 300, 272, 44);
  flowBox(s, 352, 230, 215, "Normalize", "NFKC + lowercase", C.cyan);
  arrow(s, 576, 272, 44);
  flowBox(s, 628, 230, 215, "HMAC token", "e467…e2d5", C.blue);
  arrow(s, 852, 272, 44);
  flowBox(s, 904, 230, 215, "Index lookup", "owner + token equality", C.amber);
  flowBox(s, 352, 445, 215, "Ciphertext result", "Server cannot decrypt", C.red);
  arrow(s, 576, 487, 44);
  flowBox(s, 628, 445, 215, "Local decrypt", "AES-GCM tag verified", C.green);
  textBox(s, "Deterministic token = useful search + equality leakage", 208, 610, 860, 38, 23, C.white, { bold: true, align: "center" });
  note(s, "This is the key trade-off. HMAC hides the raw string from parties without Ksearch, but identical normalized keywords under one account key produce identical tokens.", [
    "RFC 2104 HMAC: https://www.rfc-editor.org/rfc/rfc2104",
  ]);
}

// 9 — Data model
{
  const s = baseSlide(9, "Server-side data model", "Every query is owner-scoped; journal content is never a plaintext database field.");
  flowBox(s, 72, 218, 250, "users", "email · kdf_salt\nKDF params · verifier hash", C.amber);
  flowBox(s, 382, 218, 250, "journal_entries", "ciphertext · nonce · versions\nbyte count · timestamps", C.green);
  flowBox(s, 692, 218, 250, "search_index", "owner_id · token · entry_id", C.cyan);
  flowBox(s, 1002, 218, 210, "sessions", "token_hash · csrf_hash\nexpiry · revocation", C.blue);
  arrow(s, 328, 260, 42); arrow(s, 638, 260, 42); arrow(s, 948, 260, 42);
  rect(s, 148, 425, 984, 150, C.panel2, "rounded-xl", C.faint);
  textBox(s, "Database compromise reveals", 180, 452, 360, 28, 16, C.red, { bold: true });
  textBox(s, "ciphertext lengths · token equality · token-to-entry mappings · timestamps · match counts", 180, 492, 850, 62, 20, C.white, { bold: true });
  note(s, "Point out that email and operational metadata are not encrypted. The security claim is about journal content and raw keywords, under the documented leakage profile.");
}

// 10 — Landing screenshot
{
  const s = baseSlide(10, "Product experience: explain before asking for trust", "The landing page states the cryptographic boundary and the server’s role in plain language.");
  const img = await readImage("docs/screenshots/landing.png");
  s.images.add({ blob: img, contentType: "image/png", alt: "CipherJournal landing page", fit: "contain", position: { left: 82, top: 184, width: 1116, height: 472 }, geometry: "roundRect", borderRadius: "rounded-xl" });
  note(s, "Use this slide to transition from architecture to the working implementation. The interface avoids the phrase zero knowledge and links directly to protocol and leakage explanations.");
}

// 11 — Search screenshot
{
  const s = baseSlide(11, "Live encrypted search: real token, real ciphertext", "A successful browser run: one token sent, one encrypted record returned, local authenticated decryption.");
  const img = await readImage("docs/screenshots/encrypted-search.png");
  s.images.add({ blob: img, contentType: "image/png", alt: "Encrypted keyword search result", fit: "contain", position: { left: 75, top: 178, width: 1130, height: 486 }, geometry: "roundRect", borderRadius: "rounded-xl" });
  note(s, "During the live demo, type security, point to the 64-hex token, follow the six protocol stages, and open the authenticated decrypted result. The screenshot is the offline contingency.");
}

// 12 — Security lab screenshot
{
  const s = baseSlide(12, "Security research laboratory", "The app executes failure experiments with the same browser primitives used by journal operations.");
  const img = await readImage("docs/screenshots/security-lab.png");
  s.images.add({ blob: img, contentType: "image/png", alt: "CipherJournal security laboratory", fit: "contain", position: { left: 75, top: 178, width: 1130, height: 486 }, geometry: "roundRect", borderRadius: "rounded-xl" });
  note(s, "Run the four integrity experiments, then equality leakage and compromised-server view. Synthetic fixtures are clearly labeled and remain local unless the operator explicitly requests server-visible data.");
}

// 13 — Leakage
{
  const s = baseSlide(13, "What is protected—and what still leaks", "Security is a boundary with measurable residual information, not a binary label.");
  rect(s, 80, 208, 520, 390, C.panel, "rounded-2xl", C.green);
  label(s, "Protected from database theft", 112, 236, 400, C.green);
  dotPoint(s, 112, 292, C.green, "Journal plaintext", "Stored only as AES-GCM ciphertext.", 430);
  dotPoint(s, 112, 382, C.green, "Raw typed keyword", "Replaced by HMAC token before the request.", 430);
  dotPoint(s, 112, 472, C.green, "Content/search keys", "Never persisted by the server.", 430);
  rect(s, 680, 208, 520, 390, C.panel, "rounded-2xl", C.red);
  label(s, "Observable leakage", 712, 236, 400, C.red);
  dotPoint(s, 712, 292, C.red, "Equality and repetition", "Same word → same token; same query is linkable.", 430);
  dotPoint(s, 712, 382, C.red, "Access pattern", "Server sees which encrypted records match.", 430);
  dotPoint(s, 712, 472, C.red, "Sizes and timing", "Lengths, timestamps, response counts, traffic cadence.", 430);
  note(s, "This is the most important defense slide. Say exactly: CipherJournal is a client-side encrypted journal with deterministic SSE-style exact-keyword tokens under a documented leakage profile.");
}

// 14 — Failure experiments
{
  const s = baseSlide(14, "Authenticated-encryption failure experiments", "Every modified input must fail closed—no partial or best-effort plaintext.");
  const cards = [
    ["Ciphertext tamper", "Flip one byte", C.red],
    ["Wrong key", "Fresh AES key", C.blue],
    ["Wrong nonce", "Change IV byte", C.amber],
    ["Wrong tag", "Change final tag byte", C.red],
  ];
  cards.forEach((c, i) => {
    const x = 80 + i * 292;
    rect(s, x, 235, 250, 238, C.panel, "rounded-2xl", c[2]);
    textBox(s, String(i + 1), x + 28, 262, 48, 48, 28, c[2], { bold: true });
    textBox(s, c[0], x + 28, 330, 194, 48, 18, C.white, { bold: true });
    textBox(s, c[1], x + 28, 388, 194, 30, 13, C.muted);
    textBox(s, "REJECTED", x + 28, 438, 194, 26, 12, C.green, { bold: true });
  });
  textBox(s, "AES-GCM authenticates ciphertext, nonce-dependent state, AAD, and tag as one envelope.", 150, 536, 980, 56, 22, C.white, { bold: true, align: "center" });
  note(s, "Explain that decryption failures are expected security behavior. The tests assert promise rejection and never decode unauthenticated bytes.", [
    "NIST SP 800-38D: https://doi.org/10.6028/NIST.SP.800-38D",
  ]);
}

// 15 — Search latency native chart
{
  const s = baseSlide(15, "Performance: indexed token lookup scales", "Measured locally with 20 keywords per entry and 50 queries per dataset.");
  const chart = s.charts.add("line", {
    position: { left: 90, top: 196, width: 810, height: 390 },
    categories: ["100", "1,000", "10,000"],
    series: [
      { name: "Plaintext scan", values: [0.0467, 0.26835, 3.4363], line: { style: "solid", fill: C.cyan, width: 3 }, marker: { symbol: "circle", size: 8, fill: C.cyan } },
      { name: "Encrypted token index", values: [0.0112, 0.0331, 0.26625], line: { style: "solid", fill: C.amber, width: 3 }, marker: { symbol: "circle", size: 8, fill: C.amber } },
    ],
    hasLegend: true,
    legend: { position: "bottom", overlay: false, textStyle: { typeface: FONT, fontSize: "11pt", fill: C.muted } },
    xAxis: { title: { text: "Journal entries", textStyle: { typeface: FONT, fontSize: "11pt", fill: C.muted } }, textStyle: { typeface: FONT, fontSize: "10pt", fill: C.muted }, line: { style: "solid", fill: C.faint, width: 1 } },
    yAxis: { title: { text: "Median lookup time (ms)", textStyle: { typeface: FONT, fontSize: "11pt", fill: C.muted } }, min: 0, textStyle: { typeface: FONT, fontSize: "10pt", fill: C.muted }, majorGridlines: { style: "solid", fill: C.faint, width: 1 }, line: { style: "solid", fill: C.faint, width: 1 } },
    chartFill: C.bg,
    plotAreaFill: C.bg,
    chartLine: { style: "solid", fill: "none", width: 0 },
    plotAreaLine: { style: "solid", fill: "none", width: 0 },
  });
  applyPresentationChartFont(chart, { fontFamily: FONT });
  rect(s, 946, 226, 244, 116, C.panel, "rounded-xl", C.faint);
  label(s, "10,000 entries", 970, 248, 190, C.cyan);
  textBox(s, "0.266 ms", 970, 278, 190, 42, 27, C.white, { bold: true });
  rect(s, 946, 374, 244, 148, C.panel, "rounded-xl", C.faint);
  label(s, "Interpretation", 970, 396, 190, C.amber);
  textBox(s, "Fast lookup, but not leak-free. Index storage and rebuild cost still grow with token occurrences.", 970, 430, 190, 74, 13, C.white);
  note(s, "Do not present the two lines as equivalent security workloads. The plaintext scan is an illustrative in-memory baseline; the token index is faster because it stores an equality-revealing relational index.");
}

// 16 — Storage native chart
{
  const s = baseSlide(16, "Performance: the index pays in storage", "The 10,000-entry dataset produced 200,000 token-to-entry rows.");
  const chart = s.charts.add("bar", {
    position: { left: 90, top: 196, width: 820, height: 390 },
    categories: ["100", "1,000", "10,000"],
    series: [{ name: "SQLite index size (MiB)", values: [0.5117, 5.0313, 52.0625], fill: C.cyan }],
    barOptions: { direction: "column", grouping: "clustered", gapWidth: 55 },
    hasLegend: false,
    dataLabels: { showValue: true, position: "outEnd", numberFormatCode: "0.00", textStyle: { typeface: FONT, fontSize: "10pt", fill: C.white, bold: true } },
    xAxis: { title: { text: "Journal entries", textStyle: { typeface: FONT, fontSize: "11pt", fill: C.muted } }, textStyle: { typeface: FONT, fontSize: "10pt", fill: C.muted }, line: { style: "solid", fill: C.faint, width: 1 } },
    yAxis: { title: { text: "Index size (MiB)", textStyle: { typeface: FONT, fontSize: "11pt", fill: C.muted } }, min: 0, textStyle: { typeface: FONT, fontSize: "10pt", fill: C.muted }, majorGridlines: { style: "solid", fill: C.faint, width: 1 }, line: { style: "solid", fill: C.faint, width: 1 } },
    chartFill: C.bg,
    plotAreaFill: C.bg,
    chartLine: { style: "solid", fill: "none", width: 0 },
    plotAreaLine: { style: "solid", fill: "none", width: 0 },
  });
  applyPresentationChartFont(chart, { fontFamily: FONT });
  flowBox(s, 952, 222, 240, "Build time", "33 ms → 395 ms → 14.9 s", C.amber);
  flowBox(s, 952, 374, 240, "Optimization path", "Compressed postings, batching, dedicated SSE indexes", C.green);
  note(s, "The storage chart includes SQLite page and B-tree overhead. Another database format will differ, but linear growth in token occurrences remains the core trend.");
}

// 17 — Verification
{
  const s = baseSlide(17, "Verification evidence", "Correctness, security failures, build integrity, dependency health, and browser workflow.");
  const items = [
    ["Backend", "8 Pytest tests passed", C.blue],
    ["Frontend crypto", "8 Vitest tests passed", C.cyan],
    ["Production build", "TypeScript + Vite completed", C.green],
    ["Dependency audits", "0 known findings at verification", C.amber],
    ["Browser workflow", "Create → token search → local decrypt", C.green],
    ["Visual QA", "Desktop + 390 px mobile", C.cyan],
  ];
  items.forEach((it, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 80 + col * 390;
    const y = 220 + row * 170;
    rect(s, x, y, 340, 128, C.panel, "rounded-xl", C.faint);
    rect(s, x, y, 340, 5, it[2], null, "none");
    textBox(s, it[0], x + 24, y + 25, 292, 30, 16, C.white, { bold: true });
    textBox(s, it[1], x + 24, y + 68, 292, 38, 13, C.muted);
  });
  note(s, "Mention that automated tests do not prove the absence of vulnerabilities. They provide regression evidence for the implemented contracts and failure behavior.");
}

// 18 — Deployment
{
  const s = baseSlide(18, "Deployment and operations", "Local containers are complete; public deployment still requires the team’s cloud account and final URLs.");
  flowBox(s, 84, 220, 310, "Local development", "FastAPI :8000\nVite :5173", C.cyan);
  arrow(s, 410, 264, 54);
  flowBox(s, 480, 220, 310, "Docker Compose", "PostgreSQL · API · Nginx frontend", C.blue);
  arrow(s, 806, 264, 54);
  flowBox(s, 876, 220, 310, "Render blueprint", "Managed DB · backend service · static site", C.green);
  textBox(s, "Production gates", 84, 414, 270, 34, 17, C.white, { bold: true });
  dotPoint(s, 84, 466, C.green, "HTTPS + cookie topology", "Secure and SameSite settings must match real origins.", 500);
  dotPoint(s, 84, 556, C.amber, "Secrets + migrations", "Generate a secret; run Alembic during release.", 500);
  dotPoint(s, 650, 466, C.red, "CSP + supply chain", "Lock allowed origins and repeat dependency audits.", 500);
  dotPoint(s, 650, 556, C.cyan, "Smoke test + monitoring", "Verify encrypted CRUD/search without plaintext logging.", 500);
  note(s, "Be explicit: the repository contains deployable configuration, but no public URL is claimed because provider credentials and ownership were not supplied.");
}

// 19 — Limitations and roadmap
{
  const s = baseSlide(19, "Limitations and roadmap", "The next security gains require protocol changes, not cosmetic interface work.");
  flowBox(s, 80, 215, 335, "P0 · Browser hardening", "Strict CSP, dependency controls, independent review", C.red);
  flowBox(s, 472, 215, 335, "P0 · Recovery policy", "Explicit unrecoverability or a secure key-recovery design", C.amber);
  flowBox(s, 864, 215, 335, "P1 · Forward privacy", "Dynamic SSE that reduces update/search linkage", C.cyan);
  flowBox(s, 80, 405, 335, "P1 · Verifiability", "Detect omission, replay, and stale server responses", C.blue);
  flowBox(s, 472, 405, 335, "P1 · Leakage reduction", "Padding, batching, ORAM/PIR where justified", C.green);
  flowBox(s, 864, 405, 335, "P2 · Scale and sharing", "Compressed postings and public-key sharing envelopes", C.cyan);
  note(s, "Tie every roadmap item to a limitation already admitted. Avoid promising ‘full privacy’; each stronger mechanism has complexity, latency, and usability costs.");
}

// 20 — Conclusion
{
  const s = baseSlide(20, "Conclusion", "CipherJournal proves a useful trade-off—and makes the cost visible.");
  textBox(s, "Useful", 96, 218, 250, 58, 34, C.green, { bold: true });
  textBox(s, "Exact keyword search remains fast and practical.", 96, 286, 310, 74, 17, C.white);
  textBox(s, "Private", 472, 218, 330, 58, 34, C.cyan, { bold: true });
  textBox(s, "Plaintext, passwords, and content/search keys stay out of cloud storage.", 472, 286, 330, 88, 17, C.white);
  textBox(s, "Honest", 886, 218, 250, 58, 34, C.red, { bold: true });
  textBox(s, "Equality, repetition, access patterns, size, and timing still leak.", 886, 286, 294, 88, 17, C.white);
  rect(s, 96, 442, 1084, 112, C.panel2, "rounded-xl", C.faint);
  textBox(s, "CipherJournal is a client-side encrypted journal with deterministic SSE-style exact-keyword tokens under a documented leakage profile.", 138, 468, 1000, 62, 23, C.white, { bold: true, align: "center" });
  textBox(s, "Questions · Live demonstration · Repository walkthrough", 250, 612, 780, 34, 16, C.muted, { align: "center" });
  note(s, "Close with the exact security claim. Then invite questions or start the six-step live demonstration. Divide answers among the three members: cryptography/client, backend/deployment, and security/evaluation.");
}

await fs.mkdir(buildDir, { recursive: true });
await fs.mkdir(previewDir, { recursive: true });
await fs.mkdir(outputDir, { recursive: true });

for (const [index, slide] of presentation.slides.items.entries()) {
  const png = await presentation.export({ slide, format: "png", scale: 1 });
  await fs.writeFile(path.join(previewDir, `slide-${String(index + 1).padStart(2, "0")}.png`), new Uint8Array(await png.arrayBuffer()));
}

const montage = await presentation.export({ format: "webp", montage: true, scale: 0.5 });
await fs.writeFile(path.join(buildDir, "montage.webp"), new Uint8Array(await montage.arrayBuffer()));

const requirements = {
  explicitTotalSlideCount: 20,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [15, 16],
  requiredEmbeddedWorkbookChartOwnerSlides: [],
  materializeLiteralChartWorkbooks: true,
};
const fontPolicy = { basis: "design", families: [FONT] };
const stagingDir = path.join(workspaceDir, ".codex-finalizer");
await fs.mkdir(stagingDir, { recursive: true });
const candidatePath = path.join(stagingDir, "CipherJournal_Defense_candidate.pptx");
await (await PresentationFile.exportPptx(presentation)).save(candidatePath);

await finalizePresentation({
  ...requirements,
  workspaceDir,
  candidatePath,
  finalPath: finalPptx,
  pythonExecutable: RUNTIME_PYTHON,
  integrityValidatorPath: path.join(SKILL_DIR, "container_tools", "inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(SKILL_DIR, "container_tools", "inspect_presentation_layout_geometry.py"),
  layoutArgs: [
    "--expected-slide-size-emu", "12192000,6858000",
    "--validate-bullet-geometry",
    "--validate-heading-fit",
  ],
  requiredNativeTableOwnerSlides: [],
  fontPolicy,
  verifyArtifactToolImport: true,
  receiptPath: path.join(stagingDir, "CipherJournal_Defense_Presentation.validation.json"),
});

console.log(JSON.stringify({ finalPptx, finalPdf, previewDir, slides: presentation.slides.items.length }));
