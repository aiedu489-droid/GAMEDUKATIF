# Security Specification — CerdasGerak Multiplayer Rooms

## Note on Classroom Access Model
CerdasGerak invite-code rooms are designed so students can scan a QR code or type a 6-character code from any static host (including Netlify) without requiring Google Sign-In. **No PII** (no email, phone, address, or account ID) is ever stored in `/rooms/{roomCode}` or `/rooms/{roomCode}/players/{playerId}`.

## 1. Data Invariants
1. Room document IDs (`roomCode`) match `^[A-Z0-9]{4,8}$` and equal `data.code`.
2. Global room listing (`allow list` on `/rooms`) is strictly disabled (`false`) to prevent room scraping.
3. Player records cannot exist without an existing parent room (`exists(/databases/$(database)/documents/rooms/$(roomCode))`).
4. `code`, `hostId`, and `createdAt` on a room are immutable after creation.
5. `id` and `joinedAt` on a player are immutable after creation.
6. Every timestamp (`createdAt`, `updatedAt`, `joinedAt`) must equal `request.time`.
7. Shadow/extra fields are blocked on both create and update (`hasAll`/`hasOnly` + `affectedKeys().hasOnly(...)`).
8. All strings, numbers, and arrays are strictly type- and size-bounded (`questions.size() >= 1 && questions.size() <= 20`, `name.size() <= 60`, `score <= 100000`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Be Denied)
1. **Room Scraping**: `list` query on `/rooms` → DENIED (`allow list: if false`).
2. **Invalid Room Code ID**: Create `/rooms/bad_code_with_symbols!` → DENIED (`isValidRoomCode`).
3. **Oversized Room Code ID**: Create `/rooms/ABCDEFGHIJKLMNOP` → DENIED (`size() <= 8`).
4. **Ghost Field on Room Create**: Create room with extra `{ "isAdmin": true }` → DENIED (`hasOnly`).
5. **Client-Spoofed Timestamp**: Create room with `createdAt: "2020-01-01T00:00:00Z"` → DENIED (`== request.time`).
6. **Host Hijack Update**: Update room changing `hostId` to another ID → DENIED (`incoming().hostId == existing().hostId`).
7. **Unbounded Questions Array**: Create room with 25 questions → DENIED (`size() <= 20`).
8. **Orphaned Player Create**: Create `/rooms/NOPE99/players/p-1234` when room doesn't exist → DENIED (`exists(...)`).
9. **Initial Score Cheat**: Create player with `score: 9999` → DENIED (`incoming().score == 0`).
10. **Shadow Field on Player Update**: Update player with extra `{ "role": "host" }` → DENIED (`affectedKeys().hasOnly(...)`).
11. **Value Poisoning**: Update player with `name` of 500 chars or `score: "100"` → DENIED (`isValidRoomPlayer`).
12. **Player ID Poisoning**: Create player with ID `"p$bad;drop"` → DENIED (`isValidId`).
