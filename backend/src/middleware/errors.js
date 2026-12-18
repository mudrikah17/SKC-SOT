import { HttpError } from "../utils/errors.js";
import { envelope } from "../utils/response.js";

export function notFound(req, res) {
  res.status(404).json(envelope(false, "Rute tidak ditemukan", null, { code: "NOT_FOUND", requestId: req.id }));
}

export function errorHandler(error, req, res, _next) {
  if (res.headersSent) return res.end();
  const parserError = error?.type === "entity.parse.failed" || error?.type === "entity.too.large";
  const dbErrors={ER_DUP_ENTRY:[409,"DUPLICATE_RESOURCE","Data bertentangan dengan data yang sudah ada"],ER_NO_REFERENCED_ROW_2:[409,"REFERENCE_NOT_FOUND","Data referensi tidak ditemukan"],ER_ROW_IS_REFERENCED_2:[409,"RESOURCE_IN_USE","Data masih digunakan"],ER_LOCK_DEADLOCK:[409,"TRANSACTION_CONFLICT","Transaksi bertabrakan, silakan coba kembali"],ER_LOCK_WAIT_TIMEOUT:[409,"TRANSACTION_CONFLICT","Transaksi bertabrakan, silakan coba kembali"]};
  const mapped=dbErrors[error?.code];
  const status = parserError ? (error.type === "entity.too.large" ? 413 : 400) : error instanceof HttpError ? error.status : mapped?.[0]??500;
  const code = parserError ? (status === 413 ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON") : error instanceof HttpError ? error.code : mapped?.[1]??"INTERNAL_ERROR";
  const message = parserError ? (status === 413 ? "Ukuran permintaan melebihi batas" : "JSON permintaan tidak valid") : error instanceof HttpError ? error.message : mapped?.[2]??"Terjadi kesalahan internal";
  return res.status(status).json(envelope(false, message, null, { code, requestId: req.id }));
}
