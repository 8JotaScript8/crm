import { Router } from "express";
import * as contactsController from "./contacts.controller.js";

// Só liga cada URL ao controller. O prefixo /contacts é definido no app.ts.
export const contactsRouter = Router();

contactsRouter.get("/", contactsController.list);
contactsRouter.get("/:id", contactsController.getById);
contactsRouter.post("/", contactsController.create);
contactsRouter.patch("/:id", contactsController.update);
