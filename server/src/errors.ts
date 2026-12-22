// Erros "esperados" da aplicação: cada um já sabe qual status HTTP representa.
// O código lança (throw) e o middleware de erro (middlewares/error-handler.ts) responde.
export class AppError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = new.target.name; // ex: "NotFoundError", aparece nos logs
  }
}

export class BadRequestError extends AppError {
  constructor(message: string) {
    super(400, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, message);
  }
}
