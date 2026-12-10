import { ZodError } from "zod";
import { AuthRequest } from "./auth.middlewares";
import { NextFunction, Request, Response } from "express";

export const errorHandler = (err: unknown, req: AuthRequest, res: Response, next: NextFunction) => {

    if (err instanceof ZodError) {
        return res.status(400).json({
            mensaje: "error, datos introduciodos invalidos",
            errores: err.issues
        })
    }

    console.error(err);
    res.status(500).json({ mensaje: "error fallo interno" })

}