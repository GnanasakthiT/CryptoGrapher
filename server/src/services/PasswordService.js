import crypto from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(crypto.scrypt);
const SALT_BYTES = 16;
const KEY_LENGTH = 64;
const HASH_PREFIX = "scrypt";

/**
 * Provides salted scrypt password hashing and constant-time verification.
 */
export class PasswordService {
  static async hash(plainPassword) {
    const salt = crypto.randomBytes(SALT_BYTES).toString("hex");
    const derived = await scryptAsync(plainPassword, salt, KEY_LENGTH);
    return `${HASH_PREFIX}$${salt}$${Buffer.from(derived).toString("hex")}`;
  }

  static async verify(plainPassword, storedHash) {
    if (typeof storedHash !== "string") {
      return false;
    }

    const parts = storedHash.split("$");
    if (parts.length !== 3 || parts[0] !== HASH_PREFIX) {
      return false;
    }

    const [, salt, expectedHex] = parts;
    if (!salt || !expectedHex) {
      return false;
    }

    const expectedBuf = Buffer.from(expectedHex, "hex");
    const actualBuf = Buffer.from(
      await scryptAsync(plainPassword, salt, KEY_LENGTH)
    );

    if (expectedBuf.length !== actualBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuf, actualBuf);
  }
}
