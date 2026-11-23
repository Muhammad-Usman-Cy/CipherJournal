import base64


def entry_payload(entry_id="11111111-1111-4111-8111-111111111111", token="a" * 64):
    return {
        "id": entry_id,
        "ciphertext": base64.urlsafe_b64encode(b"opaque authenticated ciphertext").decode().rstrip("="),
        "nonce": base64.urlsafe_b64encode(b"123456789012").decode().rstrip("="),
        "algorithm": "AES-256-GCM",
        "crypto_version": 1,
        "key_version": 1,
        "index_tokens": [token],
    }


def test_health_and_security_headers(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"


def test_registration_login_and_invalid_login(client):
    registration = {
        "email": "student@example.com",
        "auth_verifier": "v" * 43,
        "kdf": {"salt": "AgICAgICAgICAgICAgICAg", "memory_kib": 65536, "iterations": 3, "parallelism": 1, "key_version": 1, "algorithm": "Argon2id"},
    }
    assert client.post("/api/auth/register", json=registration).status_code == 201
    client.cookies.clear()
    bootstrap = client.post("/api/auth/bootstrap", json={"email": "student@example.com"})
    assert bootstrap.status_code == 200
    assert bootstrap.json()["salt"] == registration["kdf"]["salt"]
    assert client.post("/api/auth/login", json={"email": "student@example.com", "auth_verifier": "x" * 43}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "student@example.com", "auth_verifier": "v" * 43}).status_code == 200


def test_unauthorized_and_csrf_rejection(client, authenticated):
    isolated = type(client)(client.app, base_url="http://testserver")
    assert isolated.get("/api/journal").status_code == 401
    client, _ = authenticated
    assert client.post("/api/journal", json=entry_payload()).status_code == 403


def test_encrypted_crud_and_token_search(authenticated):
    client, headers = authenticated
    payload = entry_payload()
    created = client.post("/api/journal", json=payload, headers=headers)
    assert created.status_code == 201
    assert "plaintext" not in created.text.lower()
    found = client.post("/api/search", json={"token": "a" * 64})
    assert found.status_code == 200
    assert found.json()["result_count"] == 1
    assert found.json()["entries"][0]["id"] == payload["id"]
    missing = client.post("/api/search", json={"token": "b" * 64})
    assert missing.json()["result_count"] == 0
    payload["index_tokens"] = ["c" * 64]
    assert client.put(f"/api/journal/{payload['id']}", json=payload, headers=headers).status_code == 200
    assert client.post("/api/search", json={"token": "a" * 64}).json()["result_count"] == 0
    assert client.post("/api/search", json={"token": "c" * 64}).json()["result_count"] == 1
    assert client.delete(f"/api/journal/{payload['id']}", headers=headers).status_code == 204
    assert client.post("/api/search", json={"token": "c" * 64}).json()["result_count"] == 0


def test_duplicate_tokens_and_malformed_token_rejected(authenticated):
    client, headers = authenticated
    payload = entry_payload()
    payload["index_tokens"] = ["a" * 64, "a" * 64]
    assert client.post("/api/journal", json=payload, headers=headers).status_code == 422
    assert client.post("/api/search", json={"token": "project"}).status_code == 422


def test_cross_account_access_isolated(client, authenticated):
    first, headers = authenticated
    payload = entry_payload()
    assert first.post("/api/journal", json=payload, headers=headers).status_code == 201
    second = type(client)(client.app, base_url="http://testserver")
    response = second.post("/api/auth/register", json={
        "email": "other@example.com", "auth_verifier": "z" * 43,
        "kdf": {"salt": "AwMDAwMDAwMDAwMDAwMDAw", "memory_kib": 65536, "iterations": 3, "parallelism": 1, "key_version": 1, "algorithm": "Argon2id"},
    })
    assert response.status_code == 201
    assert second.get(f"/api/journal/{payload['id']}").status_code == 404
    assert second.post("/api/search", json={"token": "a" * 64}).json()["result_count"] == 0


def test_leakage_observations_are_opaque(authenticated):
    client, headers = authenticated
    assert client.post("/api/journal", json=entry_payload(), headers=headers).status_code == 201
    client.post("/api/search", json={"token": "a" * 64})
    client.post("/api/search", json={"token": "a" * 64})
    leakage = client.get("/api/security/leakage").json()
    assert leakage["token_frequencies"][0]["frequency"] == 2
    assert leakage["token_frequencies"][0]["token_prefix"] == "a" * 16
    assert "keyword" not in str(leakage).lower()


def test_sql_injection_style_email_is_data(client):
    response = client.post("/api/auth/bootstrap", json={"email": "x' OR 1=1--@example.com"})
    assert response.status_code == 422

