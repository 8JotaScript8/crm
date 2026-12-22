import type { Request, Response } from "express";
import { BadRequestError, NotFoundError } from "../../errors.js";
import * as contactsRepository from "./contacts.repository.js";
import { contactIdParamsSchema, createContactSchema, updateContactSchema } from "./contacts.schemas.js";

// Cada função cuida só do HTTP: lê a requisição, chama o repository e responde.
// Erros são lançados (throw) e tratados pelo middleware de erro.

export async function list(_req: Request, res: Response) {
  const contacts = await contactsRepository.findAll();
  res.json(contacts);
}

export async function getById(req: Request, res: Response) {
  const { id } = contactIdParamsSchema.parse(req.params);

  const contact = await contactsRepository.findById(id);
  if (!contact) throw new NotFoundError("Contato não encontrado");

  res.json(contact);
}

export async function create(req: Request, res: Response) {
  const input = createContactSchema.parse(req.body);

  const contact = await contactsRepository.create(input);

  res.status(201).json(contact);
}

export async function update(req: Request, res: Response) {
  const { id } = contactIdParamsSchema.parse(req.params);
  const input = updateContactSchema.parse(req.body);

  if (Object.values(input).every((value) => value === undefined)) {
    throw new BadRequestError("Envie pelo menos um campo para atualizar");
  }

  const contact = await contactsRepository.update(id, input);
  if (!contact) throw new NotFoundError("Contato não encontrado");

  res.json(contact);
}
