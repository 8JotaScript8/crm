import pg from "pg";
import { pool } from "../../db.js";
import { BadRequestError, ConflictError } from "../../errors.js";
import type { CreateContactInput, UpdateContactInput } from "./contacts.schemas.js";

// Formato de um contato como a API devolve.
export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  companyId: number | null;
  companyName: string | null;
  createdAt: Date;
}

// Colunas e junção usadas por todas as consultas. "c" é o contato e "co" a empresa.
// São constantes do código (não vêm do usuário), então podem entrar no texto do SQL.
const CONTACT_COLUMNS = `
  c.id,
  c.name,
  c.email,
  c.phone,
  c.company_id AS "companyId",
  co.name      AS "companyName",
  c.created_at AS "createdAt"
`;
const JOIN_COMPANY = `LEFT JOIN companies co ON co.id = c.company_id`;

// Campos que podem ser atualizados e a coluna de cada um.
const columnByField = {
  name: "name",
  email: "email",
  phone: "phone",
  companyId: "company_id",
} as const;

// Converte os erros do banco que têm significado para o cliente.
function translateDatabaseError(error: unknown): never {
  if (error instanceof pg.DatabaseError) {
    if (error.code === "23505") throw new ConflictError("Já existe um contato com esse email");
    if (error.code === "23503") throw new BadRequestError("Empresa não encontrada");
  }
  throw error;
}

export async function findAll(): Promise<Contact[]> {
  const result = await pool.query<Contact>(`
    SELECT ${CONTACT_COLUMNS}
    FROM contacts c
    ${JOIN_COMPANY}
    ORDER BY c.id
  `);
  return result.rows;
}

export async function findById(id: number): Promise<Contact | undefined> {
  const result = await pool.query<Contact>(
    `
    SELECT ${CONTACT_COLUMNS}
    FROM contacts c
    ${JOIN_COMPANY}
    WHERE c.id = $1
    `,
    [id],
  );
  return result.rows[0];
}

export async function create(input: CreateContactInput): Promise<Contact> {
  try {
    // O CTE "c" guarda a linha inserida para juntar com a empresa na mesma consulta.
    const result = await pool.query<Contact>(
      `
      WITH c AS (
        INSERT INTO contacts (name, email, phone, company_id)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      )
      SELECT ${CONTACT_COLUMNS}
      FROM c
      ${JOIN_COMPANY}
      `,
      [input.name, input.email ?? null, input.phone ?? null, input.companyId ?? null],
    );
    return result.rows[0]!;
  } catch (error) {
    translateDatabaseError(error);
  }
}

// Devolve undefined se o contato não existir.
export async function update(id: number, input: UpdateContactInput): Promise<Contact | undefined> {
  // Monta "coluna = $n" só para os campos enviados. undefined = não enviado.
  const setClauses: string[] = [];
  const values: unknown[] = [];

  for (const field of Object.keys(columnByField) as (keyof typeof columnByField)[]) {
    const value = input[field];
    if (value === undefined) continue;

    values.push(value);
    setClauses.push(`${columnByField[field]} = $${values.length}`);
  }

  values.push(id);

  try {
    const result = await pool.query<Contact>(
      `
      WITH c AS (
        UPDATE contacts
        SET ${setClauses.join(", ")}
        WHERE id = $${values.length}
        RETURNING *
      )
      SELECT ${CONTACT_COLUMNS}
      FROM c
      ${JOIN_COMPANY}
      `,
      values,
    );
    return result.rows[0];
  } catch (error) {
    translateDatabaseError(error);
  }
}
