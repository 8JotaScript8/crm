import express from "express";
import { pool } from "./db.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { contactsRouter } from "./modules/contacts/contacts.routes.js";

export const app = express();

app.use(express.json());

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "ok" });
  } catch (error) {
    console.error("Falha ao conectar no banco:", error);
    res.status(503).json({ status: "error", database: "unreachable" });
  }
});

app.use("/contacts", contactsRouter);

// Precisa ser o último: só recebe os erros das rotas registradas antes dele.
app.use(errorHandler);
