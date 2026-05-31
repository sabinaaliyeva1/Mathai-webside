export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, message: string, code = "api_error") {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getErrorStatus(error: unknown): number {
  if (error instanceof ApiError) {
    return error.statusCode;
  }

  if (error instanceof Error && error.message === "Unauthorized") {
    return 401;
  }

  if (error instanceof Error && error.message === "Forbidden") {
    return 403;
  }

  return 500;
}

export function getErrorMessage(error: unknown, fallback = "Internal server error"): string {
  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export function getErrorCode(error: unknown): string {
  if (error instanceof ApiError) {
    return error.code;
  }

  return "internal_error";
}
