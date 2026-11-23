from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, EmailStr, Field, field_validator


OpaqueToken = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
B64Nonce = Annotated[str, Field(min_length=16, max_length=64, pattern=r"^[A-Za-z0-9_-]+={0,2}$")]


class KdfMetadata(BaseModel):
    salt: str = Field(min_length=20, max_length=128)
    memory_kib: int = Field(default=65536, ge=32768, le=262144)
    iterations: int = Field(default=3, ge=2, le=8)
    parallelism: int = Field(default=1, ge=1, le=4)
    key_version: int = 1
    algorithm: str = "Argon2id"


class RegisterRequest(BaseModel):
    email: EmailStr
    auth_verifier: str = Field(min_length=43, max_length=128)
    kdf: KdfMetadata


class LoginRequest(BaseModel):
    email: EmailStr
    auth_verifier: str = Field(min_length=43, max_length=128)


class SessionResponse(BaseModel):
    email: EmailStr
    csrf_token: str
    kdf: KdfMetadata


class BootstrapRequest(BaseModel):
    email: EmailStr


class EntryWrite(BaseModel):
    id: str = Field(pattern=r"^[0-9a-fA-F-]{36}$")
    ciphertext: str = Field(min_length=24, max_length=1_500_000)
    nonce: B64Nonce
    algorithm: str = Field(default="AES-256-GCM", pattern=r"^AES-256-GCM$")
    crypto_version: int = Field(default=1, ge=1, le=10)
    key_version: int = Field(default=1, ge=1, le=100)
    index_tokens: list[OpaqueToken] = Field(max_length=500)

    @field_validator("index_tokens")
    @classmethod
    def unique_tokens(cls, value: list[str]) -> list[str]:
        if len(set(value)) != len(value):
            raise ValueError("index tokens must be unique")
        return value


class EntryResponse(BaseModel):
    id: str
    ciphertext: str
    nonce: str
    algorithm: str
    crypto_version: int
    key_version: int
    ciphertext_bytes: int
    created_at: datetime
    updated_at: datetime


class SearchRequest(BaseModel):
    token: OpaqueToken


class SearchResponse(BaseModel):
    entries: list[EntryResponse]
    result_count: int
    server_time_ms: float
    observation_id: int

