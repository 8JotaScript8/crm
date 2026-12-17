import { Router } from "express";
import { pool } from "../db.js";

// Formato de um contato como a API devolve.
interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  companyId: number | null;
  companyName: string | null;
  createdAt: Date;
}

export const contactsRouter = Router();

contactsRouter.get("/", async (_req, res) => {
  const result = await pool.query<Contact>(`
    SELECT
      contacts.id,
      contacts.name,
      contacts.email,
      contacts.phone,
      contacts.company_id AS "companyId",
      companies.name      AS "companyName",
      contacts.created_at AS "createdAt"
    FROM contacts
    LEFT JOIN companies ON companies.id = contacts.company_id
    ORDER BY contacts.id
  `);

  res.json(result.rows);
});
