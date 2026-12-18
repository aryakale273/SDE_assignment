/**
 * An error we raise on purpose. It carries the HTTP status and a short machine-readable
 * code, so the central error handler can turn it into a consistent JSON response.
 */
export class AppError extends Error {
  constructor(status, message, code = 'ERROR', details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message, details) {
    return new AppError(400, message, 'BAD_REQUEST', details);
  }

  static unauthorized(message = 'Please sign in to continue.') {
    return new AppError(401, message, 'UNAUTHORIZED');
  }

  static notFound(resource = 'Resource') {
    return new AppError(404, `${resource} not found.`, 'NOT_FOUND');
  }

  static conflict(message) {
    return new AppError(409, message, 'CONFLICT');
  }
}
