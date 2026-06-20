# ADR-009: BYOK credential encryption & API key handling

**Status:** Accepted (2026-06-19)

## Decision

- **Provider credentials** (the customer's OpenAI/Anthropic/… keys) are encrypted at rest
  with **AES-256-GCM** under a server master key (`ENCRYPTION_KEY`, 32 bytes base64).
  Store `ciphertext`, `iv`, `auth_tag`, and a non-sensitive `last4` + `label`. The plaintext
  key is decrypted only in-memory at request time to call the provider, and is **never**
  returned to any client after creation (UI shows `••••last4`).
- **Atlas API keys** (`atlas_sk_<random>`) are shown to the user **once** at creation; we
  store only a **SHA-256 hash** + `prefix` + `last4`. Auth verifies by hashing the
  presented key and constant-time-comparing against stored hashes.

## Why

- BYOK means we hold third-party secrets — encryption at rest + never-return is the floor.
- AES-GCM is authenticated (tamper-evident) and available via Node `crypto` (no new dep).
- Hashing our own issued keys (like passwords) means a DB compromise doesn't leak usable
  gateway keys.

## Consequences

- Losing `ENCRYPTION_KEY` makes stored provider keys unrecoverable (by design) — document
  in deploy notes; rotation requires re-encrypt. Key is required at boot for the gateway.
- Master-key model (not per-user KMS envelope) is acceptable for v1; envelope/KMS is a
  later hardening step for enterprise.
