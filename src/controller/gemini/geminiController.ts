import type { Request, Response, NextFunction } from 'express';
import { okResponse, failResponse, ApiStatus } from '../../types/apiResponse.js';
import { geminiService } from '../../services/gemini/geminiServices.js';

export class GeminiController {

    public listModels = async (_req: Request, res: Response, _next: NextFunction): Promise<void> => {
        try {
            const modelos = await geminiService.getAvailableModels();
            res.status(200).json(okResponse(modelos));
        } catch (err: any) {
            console.error(err);
            res.status(500).json(failResponse(ApiStatus.INTERNAL_ERROR, err.message || 'Error al procesar en Gemini'));
        }
    }

    public changeModel = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
        try {
            const { modelName, thinkingLevelName } = req.body;

            await geminiService.setModel(modelName, thinkingLevelName);
            res.status(200).json(okResponse({}));
        } catch (err: any) {
            console.error(err);
            res.status(500).json(failResponse(ApiStatus.INTERNAL_ERROR, err.message || 'Error al cambiar modelo en Gemini'));
        }
    }

    public listConversations = async (_req: Request, res: Response, _next: NextFunction): Promise<void> => {
        try {
            const conversations = await geminiService.getConversations();
            res.status(200).json(okResponse({ conversations }));
        } catch (err: any) {
            console.error(err);
            res.status(500).json(failResponse(ApiStatus.INTERNAL_ERROR, err.message || 'Error al obtener historial de conversaciones'));
        }
    }

    public chat = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
        try {
            const { prompt, conversationId } = req.body;
            const result = await geminiService.sendPrompt(prompt, conversationId);
            res.status(200).json(okResponse(result));
        } catch (err: any) {
            console.error(err);
            res.status(500).json(failResponse(ApiStatus.INTERNAL_ERROR, err.message || 'Error al procesar el prompt en Gemini'));
        }
    }

    public crearImagen = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
        try {
            const { prompt, conversationId } = req.body;

            if (!prompt || typeof prompt !== 'string') {
                res.status(400).json(failResponse(ApiStatus.VALIDATION_ERROR, 'El parámetro "prompt" es obligatorio y debe ser un texto.'));
                return;
            }

            const result = await geminiService.createImage(prompt, conversationId);

            const imagenesBase64 = result.imagenesBuffers.map((buffer: Buffer) =>
                `data:image/png;base64,${buffer.toString('base64')}`
            );

            res.status(200).json({
                success: true,
                status: 'ok',
                data: {
                    conversationId: result.conversationId,
                    imagenes: imagenesBase64
                }
            });

        } catch (err: any) {
            console.error(err);
            if (!res.headersSent) {
                res.status(500).json(failResponse(ApiStatus.INTERNAL_ERROR, err.message || 'Error al generar o capturar la imagen en Gemini'));
            }
        }
    }

    public analizarImagen = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
        try {
            const prompt = req.body.prompt;
            const conversationId = req.body.conversationId;
            const file = req.file;

            if (!file) {
                res.status(400).json(failResponse(
                    ApiStatus.VALIDATION_ERROR,
                    'No se ha proporcionado ninguna imagen en la petición.'
                ));
                return;
            }

            const result = await geminiService.analyzeImage(
                file.buffer,
                file.mimetype,
                file.originalname,
                prompt,
                conversationId
            );

            res.status(200).json(okResponse(result));

        } catch (err: any) {
            console.error(err);
            if (!res.headersSent) {
                res.status(500).json(failResponse(
                    ApiStatus.INTERNAL_ERROR,
                    err.message || 'Error al analizar la imagen en Gemini'
                ));
            }
        }
    }

    public generarImagenDesdeImagen = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
        try {
            const prompt = req.body.prompt;
            const conversationId = req.body.conversationId;
            const file = req.file;

            if (!file) {
                res.status(400).json(failResponse(
                    ApiStatus.VALIDATION_ERROR,
                    'No se ha proporcionado ninguna imagen base en la petición.'
                ));
                return;
            }

            if (!prompt || typeof prompt !== 'string') {
                res.status(400).json(failResponse(
                    ApiStatus.VALIDATION_ERROR,
                    'El parámetro "prompt" es obligatorio y debe ser un texto.'
                ));
                return;
            }

            const result = await geminiService.generateImageFromImage(
                file.buffer,
                file.mimetype,
                file.originalname,
                prompt,
                conversationId
            );

            const imagenesBase64 = result.imagenesBuffers.map((buffer: Buffer) =>
                `data:image/png;base64,${buffer.toString('base64')}`
            );

            res.status(200).json({
                success: true,
                status: 'ok',
                data: {
                    conversationId: result.conversationId,
                    imagenes: imagenesBase64
                }
            });

        } catch (err: any) {
            console.error(err);
            if (!res.headersSent) {
                res.status(500).json(failResponse(
                    ApiStatus.INTERNAL_ERROR,
                    err.message || 'Error al generar la imagen desde la imagen base en Gemini'
                ));
            }
        }
    }

}

export const geminiController = new GeminiController();
