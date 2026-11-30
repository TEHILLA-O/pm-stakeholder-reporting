export class HttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function publicMessage(error: unknown): { status: number; message: string } {
  if (error instanceof HttpError) return { status: error.status, message: error.message };
  if (error instanceof Error) {
    const missing = /not in the portfolio|not in the history|no longer loaded/.test(error.message);
    if (error.name === "ApprovalError") return { status: 409, message: error.message };
    if (missing) return { status: 404, message: error.message };
    if (error.name === "ZodError") {
      return { status: 400, message: "The request could not be read. Check the fields and try again." };
    }
    return { status: 400, message: error.message };
  }
  return { status: 500, message: "Something went wrong." };
}
