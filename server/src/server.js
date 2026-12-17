import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env, validateEnv } from "./config/env.js";
import { CredentialModel } from "./models/CredentialModel.js";
import { UserNoteModel } from "./models/UserNoteModel.js";

async function startServer() {
  validateEnv();
  await connectDatabase(env.mongoUri);
  await Promise.all([
    UserNoteModel.syncIndexes(),
    CredentialModel.syncIndexes(),
  ]);

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`CryptoGrapher server listening on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start CryptoGrapher server:", err);
  process.exit(1);
});
