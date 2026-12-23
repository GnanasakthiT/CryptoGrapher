import { CounterModel } from "../models/CounterModel.js";
import { UserNoteModel } from "../models/UserNoteModel.js";
import { AppError } from "../utils/AppError.js";

const SEQUENCE_NAME = "USER_NOTES_SlNo";

/**
 * Encapsulates CRUD and decryption operations against USER_NOTES in MongoDB.
 */
export class UserNoteService {
  constructor(cryptoService, offlineAiService = null) {
    this.cryptoService = cryptoService;
    this.offlineAiService = offlineAiService;
  }

  async syncAiMetadata(userId) {
    if (!this.offlineAiService) return;
    await this.offlineAiService.rebuildUserMetadata(userId);
  }

  /**
   * Lists notes owned by the authenticated user ordered lexicographically by Tag.
   */
  async listNotes(userId) {
    return UserNoteModel.find(
      { UserID: userId },
      { _id: 0, SlNo: 1, Tag: 1, Notes: 1, LMDT: 1 }
    )
      .collation({ locale: "en", strength: 2 })
      .sort({ Tag: 1 })
      .lean();
  }

  /**
   * Creates a new USER_NOTES row owned by userId with auto-incremented SlNo and encrypted Notes.
   */
  async createNote(userId, { Tag, Notes }) {
    const normalizedTag = Tag.trim();

    const duplicate = await UserNoteModel.exists({
      UserID: userId,
      Tag: normalizedTag,
    });
    if (duplicate) {
      throw new AppError(409, "Tag already exists. Tag must be unique.", {
        field: "Tag",
      });
    }

    const encryptedNotes = this.cryptoService.encrypt(Notes);
    const nextSlNo = await CounterModel.getNextSequence(SEQUENCE_NAME);
    const now = new Date();

    const created = await UserNoteModel.create({
      SlNo: nextSlNo,
      UserID: userId,
      Tag: normalizedTag,
      Notes: encryptedNotes,
      LMDT: now,
    });

    await this.syncAiMetadata(userId);

    return {
      SlNo: created.SlNo,
      Tag: created.Tag,
      Notes: created.Notes,
      LMDT: created.LMDT,
    };
  }

  /**
   * Updates Tag and/or Notes for a USER_NOTES row owned by userId.
   */
  async updateNote(userId, slNo, { Tag, Notes }) {
    const existing = await UserNoteModel.findOne({ SlNo: slNo, UserID: userId });
    if (!existing) {
      throw new AppError(404, `Note with SlNo ${slNo} was not found.`);
    }

    const normalizedTag = Tag.trim();
    const duplicate = await UserNoteModel.exists({
      UserID: userId,
      Tag: normalizedTag,
      SlNo: { $ne: slNo },
    });
    if (duplicate) {
      throw new AppError(409, "Tag already exists. Tag must be unique.", {
        field: "Tag",
      });
    }

    existing.Tag = normalizedTag;
    existing.Notes = this.cryptoService.encrypt(Notes);
    existing.LMDT = new Date();
    await existing.save();

    await this.syncAiMetadata(userId);

    return {
      SlNo: existing.SlNo,
      Tag: existing.Tag,
      Notes: existing.Notes,
      LMDT: existing.LMDT,
    };
  }

  /**
   * Deletes a USER_NOTES row owned by userId.
   */
  async deleteNote(userId, slNo) {
    const deleted = await UserNoteModel.findOneAndDelete({
      SlNo: slNo,
      UserID: userId,
    }).lean();
    if (!deleted) {
      throw new AppError(404, `Note with SlNo ${slNo} was not found.`);
    }

    await this.syncAiMetadata(userId);

    return {
      SlNo: deleted.SlNo,
      Tag: deleted.Tag,
    };
  }

  /**
   * Decrypts the stored Notes payload for a USER_NOTES row owned by userId.
   */
  async decryptNote(userId, slNo) {
    const note = await UserNoteModel.findOne(
      { SlNo: slNo, UserID: userId },
      { _id: 0, SlNo: 1, Tag: 1, Notes: 1 }
    ).lean();

    if (!note) {
      throw new AppError(404, `Note with SlNo ${slNo} was not found.`);
    }

    const decryptedNotes = this.cryptoService.decrypt(note.Notes);
    return {
      SlNo: note.SlNo,
      Tag: note.Tag,
      Notes: note.Notes,
      decryptedNotes,
    };
  }
}
