/**
 * MongoDB Setup Script for CryptoGrapher (USER_NOTES)
 *
 * Usage with mongosh:
 *   mongosh "mongodb://127.0.0.1:27017/cryptographer" database/setup_user_notes.js
 */

const DB_NAME = "cryptographer";
const targetDb = db.getSiblingDB(DB_NAME);

const userNotesValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: ["SlNo", "Tag"],
    properties: {
      SlNo: {
        bsonType: ["int", "long"],
        minimum: 1,
        description: "Auto-incremented integer primary key (NOT NULL)"
      },
      Tag: {
        bsonType: "string",
        minLength: 1,
        maxLength: 80,
        pattern: "\\S",
        description: "Unique non-empty tag up to 80 characters (NOT NULL)"
      },
      Notes: {
        bsonType: ["string", "null"],
        maxLength: 500,
        description: "Optional encrypted notes string up to 500 characters (NULLABLE)"
      }
    }
  }
};

const existingCollections = targetDb.getCollectionNames();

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

targetDb.USER_NOTES.createIndex(
  { SlNo: 1 },
  { name: "pk_user_notes_slno", unique: true }
);

targetDb.USER_NOTES.createIndex(
  { Tag: 1 },
  { name: "uq_user_notes_tag", unique: true }
);

print("Setup complete for database: " + DB_NAME);
printjson(targetDb.USER_NOTES.getIndexes());
