import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { env, validateEnv } from "../src/config/env.js";
import { CredentialModel } from "../src/models/CredentialModel.js";
import { UserNoteModel } from "../src/models/UserNoteModel.js";
import { CryptoService } from "../src/services/CryptoService.js";
import { OfflineAiService } from "../src/services/OfflineAiService.js";

/**
 * One-time catch-up script:
 * 1. Sets LMDT to the current timestamp on all pre-existing USER_NOTES records.
 * 2. Feeds each user's pre-existing records into their offline AI model and stores Credentials.metadata.
 */
async function runCatchup() {
  validateEnv();
  await connectDatabase(env.mongoUri);

  const now = new Date();
  const lmdtResult = await UserNoteModel.updateMany(
    { UserID: { $exists: true } },
    { $set: { LMDT: now } }
  );

  const cryptoService = new CryptoService(env.cryptoSecret);
  const aiService = new OfflineAiService(cryptoService);

  const users = await CredentialModel.find({}, { _id: 0, UserID: 1 }).lean();
  const summaries = [];

  for (const user of users) {
    const { metadata } = await aiService.rebuildUserMetadata(user.UserID);
    summaries.push({
      UserID: user.UserID,
      totalRecords: metadata.totalRecords,
      categories: metadata.categories,
    });
  }

  console.log(
    JSON.stringify(
      {
        updatedLmdtCount: lmdtResult.modifiedCount,
        lmdtSetTo: now.toISOString(),
        usersProcessed: summaries,
      },
      null,
      2
    )
  );

  await disconnectDatabase();
}

runCatchup().catch((err) => {
  console.error("Catch-up failed:", err);
  process.exit(1);
});
