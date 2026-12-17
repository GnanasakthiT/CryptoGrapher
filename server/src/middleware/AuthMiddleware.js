import { AppError } from "../utils/AppError.js";

/**
 * Express middleware enforcing a valid Bearer session token.
 */
export function createAuthMiddleware(authService) {
  return function requireAuth(req, _res, next) {
    const header = req.headers.authorization || "";
    const match = /^Bearer\s+(.+)$/i.exec(header);

    if (!match) {
      return next(new AppError(401, "Authentication required."));
    }

    try {
      req.user = authService.verifyToken(match[1].trim());
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
