# CryptoGrapher (MERN)

Full-stack MERN web application for managing and encrypting/decrypting `USER_NOTES` payloads without user authentication.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS
- **Middleware:** Express.js
- **Backend:** Node.js
- **Database:** MongoDB (Mongoose)

## Database Schema (`USER_NOTES`)
| ColumnName | Type | Nullable / Default | Size | PrimaryKey |
|---|---|---|---|---|
| `SlNo` | Integer | `NOT NULL`, `AUTO INCREMENT` | Default | Yes (hidden in UI) |
| `Tag` | String | `NOT NULL`, `UNIQUE` | 80 | No |
| `Notes` | String | `YES` (nullable) | 500 | No |

## Database Setup Steps
1. **Start MongoDB:** Ensure MongoDB Server is running locally on `127.0.0.1:27017` (or have a MongoDB Atlas URI ready).
2. **Run the DB Creation & Index Script:**
   ```bash
   mongosh "mongodb://127.0.0.1:27017/cryptographer" database/setup_user_notes.js
   ```
   This creates:
   - `COUNTERS` collection initialized with `{ _id: "USER_NOTES_SlNo", seq: 0 }` for atomic auto-increment `SlNo`.
   - `USER_NOTES` collection with `$jsonSchema` validation (`SlNo` integer >= 1, `Tag` non-whitespace string 1..80, `Notes` nullable string <= 500).
   - Unique indexes `pk_user_notes_slno` (`SlNo`) and `uq_user_notes_tag` (`Tag`).
3. **Configure Environment:**
   - Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a strong 32+ character `CRYPTO_SECRET`.

## Running the Application
1. **Backend (`server/`):**
   ```bash
   cd server
   npm install
   npm run dev
   ```
2. **Frontend (`client/`):**
   ```bash
   cd client
   npm install
   npm run dev
   ```
