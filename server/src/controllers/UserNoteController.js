/**
 * Express controller bridging HTTP routes with UserNoteService.
 */
export class UserNoteController {
  constructor(userNoteService) {
    this.userNoteService = userNoteService;
  }

  list = async (req, res, next) => {
    try {
      const notes = await this.userNoteService.listNotes(req.user.UserID);
      res.status(200).json({ data: notes });
    } catch (err) {
      next(err);
    }
  };

  create = async (req, res, next) => {
    try {
      const created = await this.userNoteService.createNote(req.user.UserID, {
        Tag: req.body.Tag,
        Notes: req.body.Notes,
      });
      res.status(201).json({ data: created });
    } catch (err) {
      next(err);
    }
  };

  update = async (req, res, next) => {
    try {
      const updated = await this.userNoteService.updateNote(
        req.user.UserID,
        req.slNo,
        {
          Tag: req.body.Tag,
          Notes: req.body.Notes,
        }
      );
      res.status(200).json({ data: updated });
    } catch (err) {
      next(err);
    }
  };

  remove = async (req, res, next) => {
    try {
      const deleted = await this.userNoteService.deleteNote(
        req.user.UserID,
        req.slNo
      );
      res.status(200).json({ data: deleted });
    } catch (err) {
      next(err);
    }
  };

  decrypt = async (req, res, next) => {
    try {
      const result = await this.userNoteService.decryptNote(
        req.user.UserID,
        req.slNo
      );
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  };
}
