import dotenv from "dotenv";

dotenv.config();

/**
 * Loads and validates runtime environment variables.
 */
export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri:
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/cryptographer",
  cryptoSecret: process.env.CRYPTO_SECRET || "",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
};

export function validateEnv() {
  if (!env.cryptoSecret || env.cryptoSecret.trim().length < 16) {
    throw new Error(
      "CRYPTO_SECRET must be set in server/.env with at least 16 characters."
    );
  }
}
