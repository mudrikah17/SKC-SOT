import { HttpError } from "../utils/errors.js";
import { envelope } from "../utils/response.js";
export function createRequireAuth(authService) {
  return async (req, res, next) => {
    const header = req.get("authorization") ?? "";
    const match = /^Bearer\s+([^\s]+)$/i.exec(header);
    if (!match) return res.status(401).json(envelope(false, "Token Bearer diperlukan", null, { code: "UNAUTHORIZED", requestId: req.id }));
    try {
      req.user = await authService.authenticate(match[1]);
      return next();
    } catch (error) {
      if (error instanceof HttpError) return res.status(error.status).json(envelope(false, error.message, null, { code: error.code, requestId: req.id }));
      return next(error);
    }
  };
}
export function requireRoles(...roles) {
  return (req, res, next) => req.user && roles.includes(req.user.role)
    ? next()
    : res.status(403).json(envelope(false, "Peran tidak memiliki akses", null, { code: "FORBIDDEN", requestId: req.id }));
}
