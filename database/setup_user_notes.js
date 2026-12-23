/**
 * MongoDB Setup Script for CryptoGrapher (USER_NOTES)
 *
 * Usage with mongosh:
 *   mongosh "mongodb://127.0.0.1:27017/cryptographer" database/setup_user_notes.js
 */

const DB_NAME = "cryptographer";
const targetDb = db.getSiblingDB(DB_NAME);

const DEFAULT_LMDT = new Date("2026-12-16T00:00:00.000Z");

const userNotesValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: ["SlNo", "UserID", "Tag", "LMDT"],
    properties: {
      SlNo: {
        bsonType: ["int", "long"],
        minimum: 1,
        description: "Auto-incremented integer primary key (NOT NULL)"
      },
      UserID: {
        bsonType: "string",
        minLength: 1,
        maxLength: 80,
        pattern: "\\S",
        description: "Owner UserID referencing Credentials.UserID (NOT NULL)"
      },
      Tag: {
        bsonType: "string",
        minLength: 1,
        maxLength: 80,
        pattern: "\\S",
        description: "Per-user unique non-empty tag up to 80 characters (NOT NULL)"
      },
      Notes: {
        bsonType: ["string", "null"],
        maxLength: 500,
        description: "Optional encrypted notes string up to 500 characters (NULLABLE)"
      },
      LMDT: {
        bsonType: "date",
        description: "Last modified date time timestamp (default: 2026-12-16 00:00:00)"
      }
    }
  }
};

const existingCollections = targetDb.getCollectionNames();

if (existingCollections.includes("USER_NOTES")) {
  targetDb.USER_NOTES.updateMany(
    { LMDT: { $exists: false }, UserID: { $exists: true } },
    { $set: { LMDT: DEFAULT_LMDT } }
  );
}

if (!existingCollections.includes("COUNTERS")) {
  targetDb.createCollection("COUNTERS");
}

targetDb.COUNTERS.updateOne(
  { _id: "USER_NOTES_SlNo" },
  { $setOnInsert: { seq: 0 } },
  { upsert: true }
);

if (!existingCollections.includes("USER_NOTES")) {
  targetDb.createCollection("USER_NOTES", {
    validator: userNotesValidator,
    validationLevel: "strict",
    validationAction: "error"
  });
} else {
  targetDb.runCommand({
    collMod: "USER_NOTES",
    validator: userNotesValidator,
    validationLevel: "strict",
    validationAction: "error"
  });
}

try {
  targetDb.USER_NOTES.dropIndex("uq_user_notes_tag");
} catch (_err) {
  // Ignore if legacy global Tag index does not exist
}

targetDb.USER_NOTES.createIndex(
  { SlNo: 1 },
  { name: "pk_user_notes_slno", unique: true }
);

targetDb.USER_NOTES.createIndex(
  { UserID: 1, Tag: 1 },
  { name: "uq_user_notes_userid_tag", unique: true }
);

targetDb.USER_NOTES.createIndex(
  { UserID: 1, SlNo: 1 },
  { name: "idx_user_notes_userid_slno" }
);

print("Setup complete for database: " + DB_NAME);
printjson(targetDb.USER_NOTES.getIndexes());
