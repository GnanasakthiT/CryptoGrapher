import crypto from "node:crypto";
import { NOTES_MAX_LENGTH } from "../models/UserNoteModel.js";
import { AppError } from "../utils/AppError.js";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const PAYLOAD_VERSION = "v1";
const OVERHEAD_CHARS = 43; // "v1." (3) + iv b64url (16) + "." (1) + tag b64url (22) + "." (1)

/**
 * Provides AES-256-GCM encryption and decryption for USER_NOTES.Notes.
 */
export class CryptoService {
  constructor(secret) {
    if (!secret || typeof secret !== "string" || secret.trim().length < 16) {
      throw new Error(
        "CryptoService requires a secret key of at least 16 characters."
      );
    }
    this.key = crypto.createHash("sha256").update(secret, "utf8").digest();
  }

  /**
   * Estimates the resulting encrypted string length for a UTF-8 plaintext.
   */
  static estimateEncryptedLength(plainText) {
    const normalized = typeof plainText === "string" ? plainText.trim() : "";
    if (!normalized) {
      return 0;
    }
    const byteLength = Buffer.byteLength(normalized, "utf8");
    const cipherChars = Math.ceil((byteLength * 4) / 3);
    return OVERHEAD_CHARS + cipherChars;
  }

  /**
   * Encrypts a trimmed plaintext string into a compact payload bounded to 500 chars.
   */
  encrypt(plainText) {
    if (plainText === null || plainText === undefined) {
      return null;
    }
    if (typeof plainText !== "string") {
      throw new AppError(400, "Notes must be a string or null.", {
        field: "Notes",
      });
    }

    const trimmed = plainText.trim();
    if (trimmed === "") {
      return null;
    }

    const iv = crypto.randomBytes(IV_BYTES);
    const cipher = crypto.createCipheriv(ALGORITHM, this.key, iv);
    const encrypted = Buffer.concat([
      cipher.update(trimmed, "utf8"),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    const payload = [
      PAYLOAD_VERSION,
      iv.toString("base64url"),
      authTag.toString("base64url"),
      encrypted.toString("base64url"),
    ].join(".");

    if (payload.length > NOTES_MAX_LENGTH) {
      throw new AppError(
        400,
        `Encrypted Notes payload (${payload.length} chars) exceeds the ${NOTES_MAX_LENGTH}-character limit.`,
        { field: "Notes" }
      );
    }

    return payload;
  }

  /**
   * Decrypts an encrypted Notes payload back into UTF-8 plaintext.
   */
  decrypt(payload) {
    if (payload === null || payload === undefined || payload === "") {
      return null;
    }
    if (typeof payload !== "string") {
      throw new AppError(400, "Encrypted Notes payload must be a string.", {
        field: "Notes",
      });
    }

    const parts = payload.split(".");
    if (parts.length !== 4 || parts[0] !== PAYLOAD_VERSION) {
      throw new AppError(422, "Invalid encrypted Notes payload format.", {
        field: "Notes",
      });
    }

    try {
      const iv = Buffer.from(parts[1], "base64url");
      const authTag = Buffer.from(parts[2], "base64url");
      const cipherText = Buffer.from(parts[3], "base64url");

      const decipher = crypto.createDecipheriv(ALGORITHM, this.key, iv);
      decipher.setAuthTag(authTag);

      const decrypted = Buffer.concat([
        decipher.update(cipherText),
        decipher.final(),
      ]);
      return decrypted.toString("utf8");
    } catch {
      throw new AppError(
        422,
        "Unable to decrypt Notes payload with the configured server key.",
        { field: "Notes" }
      );
    }
  }
}
