"""Reproducible CipherJournal micro- and index benchmarks.

Results describe this machine and this run. They are not universal guarantees.
The benchmark uses the same algorithm families and parameters as the application.
"""
from __future__ import annotations

import base64
import csv
import hashlib
import hmac
import json
import os
import platform
import random
import sqlite3
import statistics
import tempfile
import time
from datetime import UTC, datetime
from pathlib import Path

import matplotlib.pyplot as plt
from argon2.low_level import Type, hash_secret_raw
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


ROOT = Path(__file__).resolve().parents[2]
RESULTS = ROOT / "research" / "results"
RESULTS.mkdir(parents=True, exist_ok=True)
RNG = random.Random(3002)
SIZES = [100, 1_000, 10_000]
VOCABULARY = [f"keyword-{index:04d}" for index in range(500)]
SEARCH_KEY = hashlib.sha256(b"cipherjournal-benchmark-search-key").digest()


def timer_ms(function, repetitions: int = 1) -> list[float]:
    measurements = []
    for _ in range(repetitions):
        start = time.perf_counter_ns()
        function()
        measurements.append((time.perf_counter_ns() - start) / 1_000_000)
    return measurements


def token(keyword: str) -> str:
    return hmac.new(SEARCH_KEY, keyword.encode(), hashlib.sha256).hexdigest()


def percentile(values: list[float], percentile_value: float) -> float:
    ordered = sorted(values)
    position = min(len(ordered) - 1, round((len(ordered) - 1) * percentile_value))
    return ordered[position]


def microbenchmarks() -> dict:
    salt = bytes.fromhex("a7" * 16)
    argon_times = timer_ms(
        lambda: hash_secret_raw(
            b"controlled-demo-password",
            salt,
            time_cost=3,
            memory_cost=65_536,
            parallelism=1,
            hash_len=32,
            type=Type.ID,
        ),
        repetitions=5,
    )
    aes = AESGCM(hashlib.sha256(b"benchmark-aes-key").digest())
    plaintext = b"x" * 2048
    aad = b"cipherjournal|entry|v1|benchmark"
    encrypted_samples: list[tuple[bytes, bytes]] = []

    def encrypt_once() -> None:
        nonce = os.urandom(12)
        encrypted_samples.append((nonce, aes.encrypt(nonce, plaintext, aad)))

    encryption_times = timer_ms(encrypt_once, repetitions=1_000)
    sample_nonce, sample_ciphertext = encrypted_samples[-1]
    decryption_times = timer_ms(lambda: aes.decrypt(sample_nonce, sample_ciphertext, aad), repetitions=1_000)
    hmac_times = timer_ms(lambda: token("security"), repetitions=10_000)
    return {
        "argon2id_64mib_3_iterations_ms": {
            "median": statistics.median(argon_times),
            "p95": percentile(argon_times, 0.95),
            "samples": len(argon_times),
        },
        "aes_256_gcm_encrypt_2kib_ms": {
            "median": statistics.median(encryption_times),
            "p95": percentile(encryption_times, 0.95),
            "samples": len(encryption_times),
        },
        "aes_256_gcm_decrypt_2kib_ms": {
            "median": statistics.median(decryption_times),
            "p95": percentile(decryption_times, 0.95),
            "samples": len(decryption_times),
        },
        "hmac_sha256_token_ms": {
            "median": statistics.median(hmac_times),
            "p95": percentile(hmac_times, 0.95),
            "samples": len(hmac_times),
        },
        "aes_binary_overhead_bytes": 28,
        "aes_base64_overhead_for_2kib_bytes": len(base64.urlsafe_b64encode(sample_ciphertext)) + 16 - len(plaintext),
    }


def build_dataset(size: int) -> list[tuple[str, list[str]]]:
    return [(f"entry-{index:06d}", RNG.sample(VOCABULARY, 20)) for index in range(size)]


def dataset_benchmark(size: int) -> dict:
    dataset = build_dataset(size)
    query_words = RNG.sample(VOCABULARY, 50)
    plaintext_payload_bytes = sum(sum(len(word) for word in words) for _, words in dataset)
    plaintext_times = []
    plaintext_counts = []
    for query in query_words:
        start = time.perf_counter_ns()
        matches = [entry_id for entry_id, words in dataset if query in words]
        plaintext_times.append((time.perf_counter_ns() - start) / 1_000_000)
        plaintext_counts.append(len(matches))

    with tempfile.TemporaryDirectory(prefix="cipherjournal-bench-") as temp_dir:
        database_path = Path(temp_dir) / "index.db"
        connection = sqlite3.connect(database_path)
        connection.execute("PRAGMA journal_mode=WAL")
        connection.execute("CREATE TABLE search_index (token TEXT NOT NULL, entry_id TEXT NOT NULL, UNIQUE(token, entry_id))")
        connection.execute("CREATE INDEX ix_search_token ON search_index(token)")
        insert_start = time.perf_counter_ns()
        with connection:
            connection.executemany(
                "INSERT INTO search_index(token, entry_id) VALUES (?, ?)",
                ((token(word), entry_id) for entry_id, words in dataset for word in set(words)),
            )
        insert_ms = (time.perf_counter_ns() - insert_start) / 1_000_000
        connection.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        encrypted_times = []
        result_counts = []
        network_payload_bytes = []
        for query in query_words:
            opaque = token(query)
            start = time.perf_counter_ns()
            rows = connection.execute("SELECT entry_id FROM search_index WHERE token = ?", (opaque,)).fetchall()
            encrypted_times.append((time.perf_counter_ns() - start) / 1_000_000)
            result_counts.append(len(rows))
            network_payload_bytes.append(sum(len(row[0]) for row in rows) + len(opaque))
        index_bytes = database_path.stat().st_size
        connection.close()

    assert plaintext_counts == result_counts
    return {
        "entries": size,
        "index_rows": size * 20,
        "index_build_ms": insert_ms,
        "plaintext_scan_median_ms": statistics.median(plaintext_times),
        "plaintext_scan_p95_ms": percentile(plaintext_times, 0.95),
        "encrypted_index_lookup_median_ms": statistics.median(encrypted_times),
        "encrypted_index_lookup_p95_ms": percentile(encrypted_times, 0.95),
        "client_token_median_ms": statistics.median(timer_ms(lambda: token("security"), repetitions=1_000)),
        "index_bytes": index_bytes,
        "plaintext_keyword_bytes": plaintext_payload_bytes,
        "index_to_plaintext_keyword_ratio": index_bytes / plaintext_payload_bytes,
        "average_results": statistics.mean(result_counts),
        "average_response_identifier_bytes": statistics.mean(network_payload_bytes),
    }


def charts(rows: list[dict]) -> None:
    labels = [f"{row['entries']:,}" for row in rows]
    plt.style.use("dark_background")
    figure, axis = plt.subplots(figsize=(8, 4.5), dpi=180)
    axis.plot(labels, [row["plaintext_scan_median_ms"] for row in rows], marker="o", label="Plaintext scan")
    axis.plot(labels, [row["encrypted_index_lookup_median_ms"] for row in rows], marker="o", label="Encrypted token index")
    axis.set_xlabel("Journal entries")
    axis.set_ylabel("Median server lookup time (ms)")
    axis.set_title("Search latency by dataset size")
    axis.grid(alpha=0.18)
    axis.legend()
    figure.tight_layout()
    figure.savefig(RESULTS / "search_latency.png", transparent=False)
    plt.close(figure)

    figure, axis = plt.subplots(figsize=(8, 4.5), dpi=180)
    axis.bar(labels, [row["index_bytes"] / 1024 for row in rows], color="#36d9ee")
    axis.set_xlabel("Journal entries")
    axis.set_ylabel("SQLite index size (KiB)")
    axis.set_title("Encrypted inverted index storage")
    axis.grid(axis="y", alpha=0.18)
    figure.tight_layout()
    figure.savefig(RESULTS / "index_storage.png", transparent=False)
    plt.close(figure)


def main() -> None:
    generated_at = datetime.now(UTC).isoformat()
    rows = [dataset_benchmark(size) for size in SIZES]
    result = {
        "generated_at": generated_at,
        "environment": {
            "platform": platform.platform(),
            "python": platform.python_version(),
            "processor": platform.processor() or "not reported",
            "logical_cpus": os.cpu_count(),
            "sqlite": sqlite3.sqlite_version,
        },
        "method": {
            "seed": 3002,
            "keywords_per_entry": 20,
            "vocabulary_size": 500,
            "queries_per_dataset": 50,
            "notes": "Plaintext search scans in-memory keyword lists. Encrypted search uses a parameterized SQLite equality query over HMAC-SHA-256 tokens. Client token generation is reported separately.",
        },
        "microbenchmarks": microbenchmarks(),
        "datasets": rows,
    }
    (RESULTS / "benchmark_results.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    with (RESULTS / "benchmark_results.csv").open("w", newline="", encoding="utf-8") as output:
        writer = csv.DictWriter(output, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)
    charts(rows)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()

