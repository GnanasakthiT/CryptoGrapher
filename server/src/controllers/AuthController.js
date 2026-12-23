/**
 * Express controller handling user registration, login, and profile checks.
 */
export class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  register = async (req, res, next) => {
    try {
      const result = await this.authService.register({
        UserID: req.body.UserID,
        Password: req.body.Password,
      });
      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  };

  login = async (req, res, next) => {
    try {
      const result = await this.authService.login({
        UserID: req.body.UserID,
        Password: req.body.Password,
      });
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  };

  me = async (req, res, next) => {
    try {
      const user = await this.authService.getProfile(
        req.user.UserID,
        req.user.LastLogin
      );
      res.status(200).json({ data: user });
    } catch (err) {
      next(err);
    }
  };

  updateTheme = async (req, res, next) => {
    try {
      const result = await this.authService.updateTheme(
        req.user.UserID,
        req.body.Theme
      );
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  };

  extendSession = async (req, res, next) => {
    try {
      const result = await this.authService.extendSession(
        req.user.UserID,
        req.user.LastLogin
      );
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  };

  resetPassword = async (req, res, next) => {
    try {
      const result = await this.authService.resetPassword({
        UserID: req.body.UserID,
        OldPassword: req.body.OldPassword,
        NewPassword: req.body.NewPassword,
      });
      res.status(200).json({
        data: result,
        message: "Password updated successfully.",
      });
    } catch (err) {
      next(err);
    }
  };
}
