import { z } from "zod";

// Email: primeiro limpa (espaços e maiúsculas), depois confere o formato.
// pipe passa o resultado de um schema para o próximo.
const emailSchema = z
  .string({ error: "Email inválido" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Email inválido"));

const idMessage = "id deve ser um número inteiro positivo";

// Parâmetros da URL. O id chega como texto ("5"); coerce converte para número.
export const contactIdParamsSchema = z.object({
  id: z.coerce.number({ error: idMessage }).int(idMessage).positive(idMessage),
});

export const createContactSchema = z.object({
  name: z.string({ error: "Nome é obrigatório" }).trim().min(1, "Nome é obrigatório"),
  email: emailSchema.optional(),
  phone: z.string().trim().min(1).optional(),
  companyId: z.number({ error: "companyId deve ser um número" }).int().positive().optional(),
});

// Atualização parcial: campo ausente não muda; null apaga o valor.
// name não aceita null porque no banco ele é NOT NULL.
export const updateContactSchema = z.object({
  name: z.string({ error: "Nome deve ser um texto" }).trim().min(1, "Nome não pode ficar vazio").optional(),
  email: emailSchema.nullable().optional(),
  phone: z.string().trim().min(1).nullable().optional(),
  companyId: z.number({ error: "companyId deve ser um número" }).int().positive().nullable().optional(),
});

// Tipos gerados a partir das regras: escritos uma vez só.
export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
