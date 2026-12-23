import { CredentialModel } from "../models/CredentialModel.js";
import { UserNoteModel } from "../models/UserNoteModel.js";
import { AppError } from "../utils/AppError.js";
import { OfflineAiAnalyzer } from "./OfflineAiAnalyzer.js";

/**
 * Per-user offline AI service storing analyzed metadata under Credentials.metadata.
 */
export class OfflineAiService {
  constructor(cryptoService) {
    this.cryptoService = cryptoService;
  }

  /**
   * Loads and decrypts all USER_NOTES records belonging strictly to userId.
   */
  async loadDecryptedUserNotes(userId) {
    const docs = await UserNoteModel.find(
      { UserID: userId },
      { _id: 0, SlNo: 1, Tag: 1, Notes: 1, LMDT: 1 }
    )
      .collation({ locale: "en", strength: 2 })
      .sort({ Tag: 1 })
      .lean();

    return docs.map((doc) => ({
      SlNo: doc.SlNo,
      Tag: doc.Tag,
      LMDT: doc.LMDT || null,
      decryptedNotes: doc.Notes ? this.cryptoService.decrypt(doc.Notes) : "",
    }));
  }

  /**
   * Analyzes all of a user's records and stores the updated metadata in Credentials.metadata.
   */
  async rebuildUserMetadata(userId) {
    const records = await this.loadDecryptedUserNotes(userId);
    const metadata = OfflineAiAnalyzer.buildMetadata(records);

    await CredentialModel.updateOne(
      { UserID: userId },
      { $set: { metadata } }
    );

    return { metadata, records };
  }

  /**
   * Returns the stored AI metadata for userId (initializing if missing).
   */
  async getMetadata(userId) {
    const cred = await CredentialModel.findOne(
      { UserID: userId },
      { _id: 0, metadata: 1 }
    ).lean();

    if (!cred) {
      throw new AppError(401, "User account no longer exists.");
    }

    if (!cred.metadata) {
      const rebuilt = await this.rebuildUserMetadata(userId);
      return rebuilt.metadata;
    }

    return cred.metadata;
  }

  /**
   * Answers a user question offline using their stored metadata and decrypted records.
   */
  async ask(userId, question) {
    if (typeof question !== "string" || question.trim().length === 0) {
      throw new AppError(400, "Question cannot be empty.", {
        field: "question",
      });
    }
    if (question.trim().length > 500) {
      throw new AppError(400, "Question cannot exceed 500 characters.", {
        field: "question",
      });
    }

    const records = await this.loadDecryptedUserNotes(userId);
    const metadata = OfflineAiAnalyzer.buildMetadata(records);

    await CredentialModel.updateOne(
      { UserID: userId },
      { $set: { metadata } }
    );

    const { answer, sources } = OfflineAiAnalyzer.answerQuestion(
      question.trim(),
      metadata,
      records
    );

    return {
      answer,
      sources,
      metadata,
    };
  }
}
