# CryptoGrapher

A full-stack **MERN** web application for storing **AES-256-GCM encrypted notes** with per-user authentication, automatic 2-minute session management, global theme switching, and a **100% offline AI Assistant**.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Features](#features)
- [Database Schema](#database-schema)
- [Setup Steps](#setup-steps)
- [Project Workflow](#project-workflow)
- [API Reference](#api-reference)
- [Testing & Build](#testing--build)

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React, Vite, Tailwind CSS |
| **Middleware** | Express.js (validation, auth guard, error handling) |
| **Backend** | Node.js (AES-256-GCM crypto, `scrypt` hashing, offline AI analyzer) |
| **Database** | MongoDB (Mongoose + strict `$jsonSchema` validation) |

---

## Features

### Authentication & Session Management
- **New User Registration** — Unique `UserID` enforced across UI, Express middleware, and MongoDB unique index. Passwords are stored using salted `scrypt` hashing (`scrypt$<salt>$<hash>`).
- **Existing User Login** — Verifies `UserID` and `Password` and displays the **previous** login timestamp (`First login` on initial signup).
- **Password Reset** — Available via the **Reset password?** link below **Verify & Sign In**; verifies `UserID` and old password before storing the new hashed password.
- **2-Minute Session Timer** — Displays a live `Session: MM:SS` countdown next to **Logout**.
- **Session Continuation** — At `00:30` remaining, prompts to **Continue Session** (extends by another 2 minutes without losing unsaved form inputs) or **Log Out**. If unanswered by `00:00`, auto-logs out with `"Session expired!"`.

### Encrypted Notes (`USER_NOTES`)
- **Strict Per-User Isolation** — Every user can only list, create, update, decrypt, copy, and delete their own records.
- **AES-256-GCM Encryption** — Encrypts `Notes` on the server using `CRYPTO_SECRET` (`server/.env`). Stored format: `v1.<iv>.<authTag>.<cipher>`.
- **Whitespace Trimming** — Trims leading/trailing spaces on both `Tag` and `Notes` before encrypting and saving (whitespace-only `Notes` are stored as `null`).
- **Hidden Primary Key** — `SlNo` auto-increments via MongoDB `COUNTERS` and stays hidden in the UI table.
- **Timestamp Tracking (`LMDT`)** — Stores the last modified date/time (default: `2026-12-16 00:00:00 UTC`), updated on every create and update.
- **Safe Edit & Delete** — Prompts a confirmation dialog before modifying or deleting any record.
- **Copy to Clipboard** — **Copy** button adjacent to **Decrypt** copies decrypted plaintext and alerts `"Notes copied to Clipboard!"` (or `"Empty Notes!"`).

### Search, Sorting & Pagination
- **Lexicographical Order** — Tags are always sorted alphabetically (case-insensitive).
- **Tag Search** — `searchBar` + **Search** button validates input and filters by `Tag` (case-insensitive; empty search shows all records).
- **Pagination** — Displays at most **5 records per page** with `Previous`, page numbers, and `Next`.

### Global UI Themes
- **3 Themes** — **Light** (default), **Dark**, and **Mixed** (dark outer frame with light readable cards).
- **Persistent & Global** — Centered theme bar at the bottom of the page; persists across views/reloads (`localStorage`) and per user in MongoDB (`Credentials.Theme`).

### Offline AI Mode (`✦ AI Mode`)
- **100% Local / No Internet** — Centered **AI Mode** button in the header opens a dedicated assistant view without discarding unsaved note edits.
- **Per-User Metadata** — Analyzes each user's records separately and saves metadata under `Credentials.metadata`.
- **Automatic CRUD Sync** — Re-analyzes and updates `Credentials.metadata` after every create, update, and delete.
- **Natural-Language Queries** — Supports summaries, record counts, empty notes, listing all tags, category breakdown, top keywords, URLs/emails, recent/oldest `LMDT`, longest/shortest notes, and direct `Tag` lookups.

### Multi-Layer Validation
All key rules (non-empty `Tag`, uniqueness, max lengths `80` / `500`, encrypted size budget, password strength, valid `Theme`, positive integer `SlNo`) are enforced at:
1. **UI Layer** — React form validators with inline errors.
2. **Middleware Layer** — Express validators (`NoteValidator`, `AuthValidator`).
3. **Database Layer** — Mongoose schemas, MongoDB `$jsonSchema` validators, and unique indexes.

---

## Database Schema

### `USER_NOTES`
| Column | Type | Constraints / Default | Size | Description |
|---|---|---|---|---|
| `SlNo` | Integer | `NOT NULL`, `AUTO INCREMENT`, Unique | Default | Logical primary key (**hidden in UI**) |
| `UserID` | String | `NOT NULL` | 80 | Owner referencing `Credentials.UserID` |
| `Tag` | String | `NOT NULL`, Unique per `UserID` | 80 | Compound unique index `{ UserID, Tag }` |
| `Notes` | String | `NULLABLE` | 500 | AES-256-GCM encrypted payload |
| `LMDT` | Date | `NOT NULL`, default `2026-12-16 00:00:00 UTC` | Default | Last modified timestamp |

### `Credentials`
| Column | Type | Constraints / Default | Description |
|---|---|---|---|
| `UserID` | String | `NOT NULL`, Unique (max 80) | Unique user identifier |
| `Password` | String | `NOT NULL` | Salted `scrypt` password hash |
| `LastLogin` | Date | `NOT NULL` | Updated on login; prior value shown in UI |
| `Theme` | String | `NOT NULL`, default `"light"` | `"light"`, `"dark"`, or `"mixed"` |
| `metadata` | Object | `NULLABLE`, default `null` | Per-user offline AI metadata |

### `COUNTERS`
Stores `{ _id: "USER_NOTES_SlNo", seq: 0 }` for atomic auto-incrementing `SlNo`.

---

## Setup Steps

### 1. Prerequisites
- **Node.js** (v18 or later)
- **MongoDB** running at `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)
- **`mongosh`** (for running the database setup scripts)

### 2. Create Collections, Validators & Indexes
```bash
mongosh "mongodb://127.0.0.1:27017/cryptographer" database/setup_user_notes.js
mongosh "mongodb://127.0.0.1:27017/cryptographer" database/setup_credentials.js
```

### 3. Configure Environment Variables
Copy the template and set a strong secret key (16+ characters, 32+ recommended):

```bash
cp server/.env.example server/.env
```

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/cryptographer
CRYPTO_SECRET=your-long-random-32-plus-character-secret-key
CLIENT_ORIGIN=http://localhost:5173
```

### 4. Install Dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 5. Catch-Up Pre-Existing Records *(Only When Migrating Old Data)*
Sets `LMDT` to the current timestamp on existing `USER_NOTES` records and builds `Credentials.metadata` for all existing users:

```bash
cd server
node scripts/catchupAiMetadata.js
```

### 6. Start the Application
Run the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

> **Note:** On Windows PowerShell, if `npm.ps1` is blocked by execution policy, use `npm.cmd` instead of `npm`.

---

## Project Workflow

```mermaid
flowchart TD
    A["Server Startup (Validate .env, Connect MongoDB, Sync Indexes)"] --> B["Auth Screen (Sign In / New User / Reset Password)"]
    B -->|"Valid Credentials"| C["Issue 2-Min Token + Previous LastLogin + Saved Theme"]
    C --> D["Notes Workspace (Sorted by Tag, 5/page, SlNo Hidden)"]
    D --> E["CRUD: Create / Edit / Delete (Trim + AES-256-GCM + LMDT)"]
    E --> F["ConfirmModal (Edit & Delete)"]
    F --> G["Rebuild User's Credentials.metadata (Offline AI)"]
    D --> H["Search / Decrypt / Copy to Clipboard"]
    D --> I["✦ AI Mode (Local Q&A via /api/ai)"]
    D --> J["Session Timer (00:30 Warning -> Extend +2m or Logout)"]
```

### Step-by-Step Flow
1. **Startup:** The backend validates `CRYPTO_SECRET`, connects to MongoDB, syncs Mongoose indexes, and mounts `/api/auth`, `/api/notes`, and `/api/ai`.
2. **Authentication:** Users can register (**New User**), sign in (**Existing User**), or update their password (**Reset password?**). Successful login returns a signed **2-minute token**, the **previous** `LastLogin`, and their saved `Theme`.
3. **Theme Persistence:** Selecting **Light**, **Dark**, or **Mixed** in the bottom bar updates the UI globally (`localStorage` + `data-theme`) and saves to `Credentials.Theme`.
4. **Session Control:** `Session: MM:SS` counts down near **Logout**. At `00:30` remaining, a modal asks to **Continue Session** (calls `POST /api/auth/extend` for +2 minutes while preserving unsaved drafts) or **Log Out**. At `00:00`, it logs out automatically and alerts `"Session expired!"`.
5. **Notes Operations:**
   - **List:** Loads only the logged-in user's notes sorted lexicographically by `Tag`, filtered via `searchBar`, and paginated (5 rows/page).
   - **Create / Edit:** Validates and trims `Tag` and `Notes`, encrypts with AES-256-GCM, updates `LMDT`, saves to MongoDB, and re-syncs `Credentials.metadata`. Edits require confirmation.
   - **Decrypt / Copy:** Decrypts on demand for the owner; **Copy** writes plaintext to the clipboard and alerts `"Notes copied to Clipboard!"` (or `"Empty Notes!"`).
   - **Delete:** Requires confirmation, deletes the owner's record, and re-syncs `Credentials.metadata`.
6. **AI Mode:** Clicking **✦ AI Mode** opens the offline assistant (`AiAssistantView`) while keeping any unsaved form draft intact. Questions hit `POST /api/ai/ask` and are answered locally from that user's decrypted records and metadata.

---

## API Reference

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | No | Health check |
| `POST` | `/api/auth/register` | No | Create new user in `Credentials` |
| `POST` | `/api/auth/login` | No | Verify credentials, return 2-min token & previous `LastLogin` |
| `POST` | `/api/auth/reset-password` | No | Verify `UserID` + old password and update password |
| `GET` | `/api/auth/me` | Bearer | Validate session and return user profile & `Theme` |
| `PATCH` | `/api/auth/theme` | Bearer | Save user's UI theme (`light` / `dark` / `mixed`) |
| `POST` | `/api/auth/extend` | Bearer | Extend active session by another 2 minutes |
| `GET` | `/api/notes` | Bearer | List current user's notes sorted by `Tag` |
| `POST` | `/api/notes` | Bearer | Encrypt & create note, update `LMDT` & AI metadata |
| `PUT` | `/api/notes/:slNo` | Bearer | Update & re-encrypt owned note, update `LMDT` & AI metadata |
| `DELETE` | `/api/notes/:slNo` | Bearer | Delete owned note & rebuild AI metadata |
| `POST` | `/api/notes/:slNo/decrypt` | Bearer | Decrypt an owned note's `Notes` payload |
| `GET` | `/api/ai/metadata` | Bearer | Retrieve current user's offline AI metadata |
| `POST` | `/api/ai/ask` | Bearer | Ask the offline AI about the current user's records |

---

## Testing & Build

```bash
# Run backend unit & API tests
cd server
npm test

# Build frontend for production
cd client
npm run build
```
