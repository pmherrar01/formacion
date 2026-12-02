import prisma from "../prisma";
import { Request, Response } from 'express';
import { ZodError } from "zod";
import { validarId } from "../schemas/id.schema";
import { createProjectSchema } from "../schemas/createProject.schema";
import { Prisma } from "@prisma/client";

export const createProject = async (req: Request, res: Response) => {

    try {
        const datosVAlidados = createProjectSchema.parse(req.body);
        const newProject = await prisma.project.create({
            data: datosVAlidados
        });

        res.status(201).json({ mensaje: "projecto creado correctamente", project: newProject })
    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(400).json({
                mensaje: "datos de entrada invalidos",
                errores: error.issues
            })
        }
        console.error(error)
        res.status(500).json({ mensaje: "error al crear el projecto" })
    }

}

export const getProjects = async (req: Request, res: Response) => {
    try {
        const todosLosProjects = await prisma.project.findMany();

        res.status(200).json({ mensaje: "listado de todos los projectos: ", projects: todosLosProjects })
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: "error al listar los projectos" })
    }
}

export const getProjectById = async (req: Request, res: Response) => {
    try {

        const idFormateado = validarId.parse(req.params.id);

        const project = await prisma.project.findUnique({
            where: {
                id: idFormateado
            }, include: {
                tickets: true
            }
        });

        if (project === null) {
            return res.status(404).json({
                mensaje: "no existe ese id de proyecto"
            })
        }

        res.status(200).json({ mensaje: "projecto filtrado por el id: ", project: project })

    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(400).json({
                mensaje: "datos invalidos",
                errores: error.issues
            })
        }
        console.error(error);
        res.status(500).json({ mensaje: "error al mostrar el projecto filtrnado por id" })
    }
}

export const deleteProject = async (req: Request, res: Response) => {
    try {
        const idFormateado = validarId.parse(req.params.id);

        const project = await prisma.project.delete({
            where: {
                id: idFormateado
            }
        })

        res.status(200).json({ mensaje: "Borrado prefectamente el projecto con id: ", idFormateado })
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2025") {
                return res.status(404).json({
                    mensaje: "EL projecto que intestas borrar no existe"
                })
            }
        }

        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2003") {
                return res.status(409).json({
                    mensaje: "EL projecto que intestas borrar no se puede borrar por que hay tickets asociados a el "
                })
            }
        }

        if (error instanceof ZodError) {
            return res.status(400).json({
                mensaje: "Error en los datos introducidos referentes al projecto que deseas borrar",
                errores: error.issues
            })
        }

        console.error(error);
        res.status(500).json({ mensaje: "Error al borrar el projecto" })
    }
}