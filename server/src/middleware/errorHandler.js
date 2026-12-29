export function errorHandler(err, _req, res, _next) {
  const status = err?.statusCode || err?.status || 500;
  const message =
    status >= 500 ? "Internal server error" : err?.message || "Request failed";
  if (status >= 500) {
    console.error("[server error]", {
      name: err?.name,
      code: err?.code,
      message: err?.message,
      details: err?.details,
      hint: err?.hint,
      cause: err?.cause?.message || err?.cause,
    });
  }
  res.status(status).json({ error: message });
}
