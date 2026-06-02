import type { Request, Response, NextFunction } from 'express';
import { okResponse, failResponse, ApiStatus } from '../../types/apiResponse.js';
import { geminiService } from '../../services/gemini /geminiServices.js';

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

    public chat = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
        try {
            const { prompt } = req.body;
            const respuesta = await geminiService.sendPrompt(prompt);
            res.status(200).json(okResponse({ respuesta }));
        } catch (err: any) {
            console.error(err);
            res.status(500).json(failResponse(ApiStatus.INTERNAL_ERROR, err.message || 'Error al procesar el prompt en Gemini'));
        }
    }

    public crearImagen = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
        try {
            const { prompt } = req.body;

            if (!prompt || typeof prompt !== 'string') {
                res.status(400).json(failResponse(ApiStatus.VALIDATION_ERROR, 'El parámetro "prompt" es obligatorio y debe ser un texto.'));
                return;
            }

            const imagenesBuffers: Buffer[] = await geminiService.createImage(prompt);

            const imagenesBase64 = imagenesBuffers.map(buffer =>
                `data:image/png;base64,${buffer.toString('base64')}`
            );

            res.status(200).json({
                success: true,
                status: 'ok',
                data: {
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

}

export const geminiController = new GeminiController();
