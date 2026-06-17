/**
 * Custom error class for API errors.
 *
 * Unlike a plain Error, this also stores the HTTP status code
 * and any extra data the server sent back (e.g. field-level
 * validation errors).
 */
export class ApiError extends Error {
  /** HTTP status code (e.g. 409, 422, 429). 0 means a network error. */
  readonly status: number;

  /** Extra data from the server response (or null if none). */
  readonly data: Record<string, unknown> | null;

  constructor(
    message: string,
    status: number,
    data: Record<string, unknown> | null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}
