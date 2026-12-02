import { z } from "zod";

export const validarId = z.coerce.number().int().positive()