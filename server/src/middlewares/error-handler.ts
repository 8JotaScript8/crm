import type { ErrorRequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../errors.js";

// Middleware de erro: o Express o reconhece por ter 4 parâmetros (error, req, res, next).
// Todo erro lançado numa rota (inclusive em funções async, no Express 5) chega aqui.
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  // Dados inválidos (parse do Zod falhou)
  if (error instanceof z.ZodError) {
    res.status(400).json({
      error: "Dados inválidos",
      fields: z.flattenError(error).fieldErrors,
    });
    return;
  }

  // Erros esperados que a própria aplicação lançou (404, 409...)
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }

  // Corpo com JSON mal formado, ex: {"name": "Ana"  (sem fechar a chave)
  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ error: "JSON inválido no corpo da requisição" });
    return;
  }

  // Qualquer outra coisa é um erro nosso: registra no log e não expõe detalhes ao cliente.
  console.error(error);
  res.status(500).json({ error: "Erro interno do servidor" });
};
