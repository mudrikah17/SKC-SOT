export class HttpError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
export const unauthorized = () => new HttpError(401, "UNAUTHORIZED", "Email atau kata sandi tidak cocok");
