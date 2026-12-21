/**
 * MongoDB Setup Script for CryptoGrapher Credentials Relation
 *
 * Usage with mongosh:
 *   mongosh "mongodb://127.0.0.1:27017/cryptographer" database/setup_credentials.js
 */

const DB_NAME = "cryptographer";
const targetDb = db.getSiblingDB(DB_NAME);

const credentialsValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: ["UserID", "Password", "LastLogin", "Theme"],
    properties: {
      UserID: {
        bsonType: "string",
        minLength: 1,
        maxLength: 80,
        pattern: "\\S",
        description: "Unique non-empty user ID up to 80 characters"
      },
      Password: {
        bsonType: "string",
        minLength: 1,
        maxLength: 255,
        pattern: "\\S",
        description: "Encrypted/hashed password string"
      },
      LastLogin: {
        bsonType: "date",
        description: "Timestamp of the user's last login"
      },
      Theme: {
        bsonType: "string",
        enum: ["light", "dark", "mixed"],
        description: "User UI theme preference (default: light)"
      }
    }
  }
};

const existingCollections = targetDb.getCollectionNames();

if (existingCollections.includes("Credentials")) {
  targetDb.Credentials.updateMany(
    { Theme: { $exists: false } },
    { $set: { Theme: "light" } }
  );
}

if (!existingCollections.includes("Credentials")) {
  targetDb.createCollection("Credentials", {
    validator: credentialsValidator,
    validationLevel: "strict",
    validationAction: "error"
  });
} else {
  targetDb.runCommand({
    collMod: "Credentials",
    validator: credentialsValidator,
    validationLevel: "strict",
    validationAction: "error"
  });
}

targetDb.Credentials.createIndex(
  { UserID: 1 },
  { name: "uq_credentials_userid", unique: true }
);

print("Credentials setup complete for database: " + DB_NAME);
printjson(targetDb.Credentials.getIndexes());
