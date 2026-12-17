import express from "express";
import { pool } from "./db.js";
import { contactsRouter } from "./routes/contacts.js";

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
