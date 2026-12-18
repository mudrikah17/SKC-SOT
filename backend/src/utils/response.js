export function envelope(success, message, data = null, meta = null) {
  return { success, message, data, meta };
}
