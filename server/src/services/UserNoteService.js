import { CounterModel } from "../models/CounterModel.js";
import { UserNoteModel } from "../models/UserNoteModel.js";
import { AppError } from "../utils/AppError.js";

const SEQUENCE_NAME = "USER_NOTES_SlNo";

/**
 * Encapsulates CRUD and decryption operations against USER_NOTES in MongoDB.
 */
export class UserNoteService {
  constructor(cryptoService) {
    this.cryptoService = cryptoService;
  }

  /**
   * Lists all notes ordered by SlNo ascending.
   */
  async listNotes() {
    return UserNoteModel.find({}, { _id: 0, SlNo: 1, Tag: 1, Notes: 1 })
      .sort({ SlNo: 1 })
      .lean();
  }

  /**
   * Creates a new USER_NOTES row with an auto-incremented SlNo and encrypted Notes.
   */
  async createNote({ Tag, Notes }) {
    const normalizedTag = Tag.trim();

    const duplicate = await UserNoteModel.exists({ Tag: normalizedTag });
    if (duplicate) {
      throw new AppError(409, "Tag already exists. Tag must be unique.", {
        field: "Tag",
      });
    }

    const encryptedNotes = this.cryptoService.encrypt(Notes);
    const nextSlNo = await CounterModel.getNextSequence(SEQUENCE_NAME);

    const created = await UserNoteModel.create({
      SlNo: nextSlNo,
      Tag: normalizedTag,
      Notes: encryptedNotes,
    });

    return {
      SlNo: created.SlNo,
      Tag: created.Tag,
      Notes: created.Notes,
    };
  }

  /**
   * Updates Tag and/or Notes for an existing USER_NOTES row identified by SlNo.
   */
  async updateNote(slNo, { Tag, Notes }) {
    const existing = await UserNoteModel.findOne({ SlNo: slNo });
    if (!existing) {
      throw new AppError(404, `Note with SlNo ${slNo} was not found.`);
    }

    const normalizedTag = Tag.trim();
    const duplicate = await UserNoteModel.exists({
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
    await existing.save();

    return {
      SlNo: existing.SlNo,
      Tag: existing.Tag,
      Notes: existing.Notes,
    };
  }

  /**
   * Deletes a USER_NOTES row by SlNo.
   */
  async deleteNote(slNo) {
    const deleted = await UserNoteModel.findOneAndDelete({ SlNo: slNo }).lean();
    if (!deleted) {
      throw new AppError(404, `Note with SlNo ${slNo} was not found.`);
    }

    return {
      SlNo: deleted.SlNo,
      Tag: deleted.Tag,
    };
  }

  /**
   * Decrypts the stored Notes payload for a USER_NOTES row identified by SlNo.
   */
  async decryptNote(slNo) {
    const note = await UserNoteModel.findOne(
      { SlNo: slNo },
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
