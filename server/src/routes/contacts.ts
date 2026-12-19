import { Router, type Response } from "express";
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

// Email: primeiro limpa (espaços e maiúsculas), depois confere o formato.
// pipe passa o resultado de um schema para o próximo. Com z.email().trim(),
// o formato seria conferido antes de tirar os espaços.
const emailSchema = z
  .string({ error: "Email inválido" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Email inválido"));

// Regras para criar um contato. Valem enquanto o programa roda (momento 2).
const createContactSchema = z.object({
  name: z.string({ error: "Nome é obrigatório" }).trim().min(1, "Nome é obrigatório"),
  email: emailSchema.optional(),
  phone: z.string().trim().min(1).optional(),
  companyId: z.number({ error: "companyId deve ser um número" }).int().positive().optional(),
});

// Tipo gerado a partir das regras acima (momento 1). Não precisa escrever à mão.
type CreateContactInput = z.infer<typeof createContactSchema>;

// Regras para atualizar. Todo campo é opcional: o que não vier continua como está.
// null significa "apagar o valor" (ex: companyId: null tira o contato da empresa).
// name não aceita null porque no banco ele é NOT NULL.
const updateContactSchema = z.object({
  name: z.string({ error: "Nome deve ser um texto" }).trim().min(1, "Nome não pode ficar vazio").optional(),
  email: emailSchema.nullable().optional(),
  phone: z.string().trim().min(1).nullable().optional(),
  companyId: z.number({ error: "companyId deve ser um número" }).int().positive().nullable().optional(),
});

type UpdateContactInput = z.infer<typeof updateContactSchema>;

// Lista fixa de campos que podem ser atualizados e a coluna de cada um.
// Os nomes de coluna do SQL saem daqui, nunca do que o usuário mandou.
const columnByField = {
  name: "name",
  email: "email",
  phone: "phone",
  companyId: "company_id",
} as const;

// O id chega na URL como texto ("5"). coerce converte para número antes de validar.
const idParamSchema = z.coerce.number().int().positive();

// Converte os erros do banco que têm uma resposta certa. Devolve true se respondeu.
function handleDatabaseError(error: unknown, res: Response): boolean {
  if (error instanceof pg.DatabaseError && error.code === "23505") {
    res.status(409).json({ error: "Já existe um contato com esse email" });
    return true;
  }
  if (error instanceof pg.DatabaseError && error.code === "23503") {
    res.status(400).json({ error: "Empresa não encontrada" });
    return true;
  }
  return false;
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
    if (handleDatabaseError(error, res)) return;
    throw error;
  }
});

contactsRouter.patch("/:id", async (req, res) => {
  const parsedId = idParamSchema.safeParse(req.params.id);

  if (!parsedId.success) {
    res.status(400).json({ error: "id deve ser um número inteiro positivo" });
    return;
  }

  const parsed = updateContactSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: "Dados inválidos",
      fields: z.flattenError(parsed.error).fieldErrors,
    });
    return;
  }

  const input: UpdateContactInput = parsed.data;

  // Monta "coluna = $n" só para os campos enviados. undefined = não enviado.
  const setClauses: string[] = [];
  const values: unknown[] = [];

  for (const field of Object.keys(columnByField) as (keyof typeof columnByField)[]) {
    const value = input[field];
    if (value === undefined) continue;

    values.push(value);
    setClauses.push(`${columnByField[field]} = $${values.length}`);
  }

  if (setClauses.length === 0) {
    res.status(400).json({ error: "Envie pelo menos um campo para atualizar" });
    return;
  }

  values.push(parsedId.data);
  const idPlaceholder = `$${values.length}`;

  try {
    const result = await pool.query<Contact>(
      `
      WITH updated AS (
        UPDATE contacts
        SET ${setClauses.join(", ")}
        WHERE id = ${idPlaceholder}
        RETURNING *
      )
      SELECT
        updated.id,
        updated.name,
        updated.email,
        updated.phone,
        updated.company_id AS "companyId",
        companies.name     AS "companyName",
        updated.created_at AS "createdAt"
      FROM updated
      LEFT JOIN companies ON companies.id = updated.company_id
      `,
      values,
    );

    const contact = result.rows[0];

    if (!contact) {
      res.status(404).json({ error: "Contato não encontrado" });
      return;
    }

    res.json(contact);
  } catch (error) {
    if (handleDatabaseError(error, res)) return;
    throw error;
  }
});
