import { Router } from "express";
import pg from "pg";
import { z } from "zod";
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

// Regras para criar um contato. Valem enquanto o programa roda (momento 2).
const createContactSchema = z.object({
  name: z.string({ error: "Nome é obrigatório" }).trim().min(1, "Nome é obrigatório"),
  email: z.email("Email inválido").trim().toLowerCase().optional(),
  phone: z.string().trim().min(1).optional(),
  companyId: z.number({ error: "companyId deve ser um número" }).int().positive().optional(),
});

// Tipo gerado a partir das regras acima (momento 1). Não precisa escrever à mão.
type CreateContactInput = z.infer<typeof createContactSchema>;

// O id chega na URL como texto ("5"). coerce converte para número antes de validar.
const idParamSchema = z.coerce.number().int().positive();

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

contactsRouter.get("/:id", async (req, res) => {
  const parsedId = idParamSchema.safeParse(req.params.id);

  if (!parsedId.success) {
    res.status(400).json({ error: "id deve ser um número inteiro positivo" });
    return;
  }

  const result = await pool.query<Contact>(
    `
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
    WHERE contacts.id = $1
    `,
    [parsedId.data],
  );

  const contact = result.rows[0];

  if (!contact) {
    res.status(404).json({ error: "Contato não encontrado" });
    return;
  }

  res.json(contact);
});

contactsRouter.post("/", async (req, res) => {
  const parsed = createContactSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: "Dados inválidos",
      fields: z.flattenError(parsed.error).fieldErrors,
    });
    return;
  }

  const input: CreateContactInput = parsed.data;

  try {
    // Insere e, na mesma consulta, junta com a empresa para devolver o mesmo formato do GET.
    const result = await pool.query<Contact>(
      `
      WITH inserted AS (
        INSERT INTO contacts (name, email, phone, company_id)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      )
      SELECT
        inserted.id,
        inserted.name,
        inserted.email,
        inserted.phone,
        inserted.company_id AS "companyId",
        companies.name      AS "companyName",
        inserted.created_at AS "createdAt"
      FROM inserted
      LEFT JOIN companies ON companies.id = inserted.company_id
      `,
      [input.name, input.email ?? null, input.phone ?? null, input.companyId ?? null],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error instanceof pg.DatabaseError && error.code === "23505") {
      res.status(409).json({ error: "Já existe um contato com esse email" });
      return;
    }
    if (error instanceof pg.DatabaseError && error.code === "23503") {
      res.status(400).json({ error: "Empresa não encontrada" });
      return;
    }
    throw error;
  }
});
