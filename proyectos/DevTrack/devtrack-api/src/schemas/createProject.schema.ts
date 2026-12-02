import { z } from "zod";

export const createProjectSchema = z.object({
    name: z.string().min(3, "El nombre deve de tener al menos 3 carazteres"),
    description: z.string().optional()
})