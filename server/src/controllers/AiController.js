/**
 * Express controller exposing offline AI metadata and question-answering endpoints.
 */
export class AiController {
  constructor(offlineAiService) {
    this.offlineAiService = offlineAiService;
  }

  getMetadata = async (req, res, next) => {
    try {
      const metadata = await this.offlineAiService.getMetadata(req.user.UserID);
      res.status(200).json({ data: metadata });
    } catch (err) {
      next(err);
    }
  };

  ask = async (req, res, next) => {
    try {
      const result = await this.offlineAiService.ask(
        req.user.UserID,
        req.body?.question
      );
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  };
}
