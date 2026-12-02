export class AppError extends Error {
  readonly code: string;
  readonly details?: unknown;

  constructor(code: string, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.details = details;
  }
}

export function userMessage(error: unknown) {
  if (error instanceof AppError) {
    return error.message;
  }

  if (error && typeof error === "object") {
    if ("body" in error) {
      const body = (error as { body?: { message?: string } }).body;
      if (body?.message) {
        return body.message;
      }
    }

    if ("code" in error && (error as { code?: string }).code === "23505") {
      return "That email, student number, or copy code is already in use.";
    }

    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
  }

  return "Something went wrong. Try again.";
}
