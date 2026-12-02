import prisma from "../prisma";
import { Request, Response } from "express";
import { createTicketSchema } from "../schemas/ticket.schema";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { AuthRequest } from "../middlewares/auth.middlewares";
import { validarId } from "../schemas/id.schema";
import { statusTicketSchema } from "../schemas/ticket.schema";

export const createTicket = async (req: AuthRequest, res: Response) => {
    try {
        const validatedData = createTicketSchema.parse(req.body);

        const project = await prisma.project.findUnique({
            where: {
                id: validatedData.projectId
            }
        });

        if (project === null) {
            return res.status(404).json({
                mensaje: "error no se encontro ese projecto"
            })
        }

        if (validatedData.assigneeId != null) {
            const persona = await prisma.user.findUnique({
                where: { id: validatedData.assigneeId }
            });

            if (persona === null) {
                return res.status(404).json({
                    mensaje: "error con los datos introduccidos del usuario "
                })
            }
        }

        const newTicket = await prisma.ticket.create({
            data: validatedData
        });

        res.status(201).json({ mensaje: "ticket creado correctamente", ticket: newTicket });

    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(400).json({
                mensaje: "datos de entrada invalidos",
                errores: error.issues
            });
        }

        console.error(error);
        res.status(500).json({ mensaje: "Error al intentar crear el ticket" })
    }
};

export const updateTicketStatus = async (req: Request, res: Response) => {
    try {
        const idFormateado = validarId.parse(req.params.id);

        const status = statusTicketSchema.parse(req.body);

        const ticket = await prisma.ticket.findUnique({
            where: {
                id: idFormateado
            }
        });

        if (ticket === null) {
            return res.status(404).json({
                mensaje: "no existe ese id de ticket"
            })
        }

        const nuevoStadoTicket = await prisma.ticket.update({
            where: {
                id: idFormateado
            }, data: status

        })

        res.status(200).json({ mensaje: "ticket actualizado", ticket: nuevoStadoTicket })

    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(400).json({
                mensaje: "fallo en los datos introduccidos",
                errores: error.issues
            })
        }
        console.error(error)
        res.status(500).json({ mensaje: "error al actualizar el estado" })
    }
}

export const deleteTicket = async (req: Request, res: Response) => {

    try {
        const idFormateado = validarId.parse(req.params.id);

        const ticketABorrar = await prisma.ticket.delete({
            where: {
                id: idFormateado
            }
        });

        res.status(200).json({ mensaje: "ticket eliminado correctamente", ticket: ticketABorrar })
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2025") {
                return res.status(404).json({ mensaje: "El ticket que intentas borrar no existe" })
            }
        }


        if (error instanceof ZodError){
            return res.status(400).json({
                mensaje: "Error en los datos introducidos referentes al ticket que deseas borrar",
                errores: error.issues
            })
        }

        console.error(error);
        res.status(500).json({ mensaje: "Error al intentar eliminar el ticket" });
    }
}

export const mostrarTicketsPorUser = async (req: AuthRequest, res: Response) => {
    try {

        const tickets = await prisma.ticket.findMany({
            where: {
                assigneeId: req.user.id
            }
        })

        return res.status(200).json({ mensaje: "Los tickets asociados a este usuario son: ", tickets })

    } catch (error) {
        res.status(500).json({ mensaje: "Error al intentar mostrar los tickets del usurio" })
    }
} 