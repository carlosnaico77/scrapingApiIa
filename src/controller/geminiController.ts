import type { Request, Response, NextFunction } from 'express';
import { okResponse, failResponse, ApiStatus } from '../types/apiResponse.js';
import { geminiService } from '../services/suppliers/gemini /geminiServices.js';

export class GeminiController {

   
    public listModels = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const modelos = await geminiService.getAvailableModels();
            res.status(200).json(okResponse(modelos, 'Modelos obtenidos exitosamente'));
        } catch (err: any) {
            console.error("❌ Error en listModels:", err);
            res.status(500).json(failResponse(ApiStatus.INTERNAL_ERROR, err.message || 'Error al procesar en Gemini'));
        }
    }

    public changeModel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { modelName, thinkingLevelName } = req.body;


            await geminiService.setModel(modelName, thinkingLevelName);
            res.status(200).json(okResponse({}, 'Modelo/Nivel cambiado exitosamente'));
        } catch (err: any) {
            console.error("❌ Error en changeModel:", err);
            res.status(500).json(failResponse(ApiStatus.INTERNAL_ERROR, err.message || 'Error al cambiar modelo en Gemini'));
        }
    }
    public chat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { prompt } = req.body;
            const respuesta = await geminiService.sendPrompt(prompt);
            res.status(200).json(okResponse({ respuesta }, 'Respuesta obtenida exitosamente'));
        } catch (err: any) {
            console.error("❌ Error en chat:", err);
            res.status(500).json(failResponse(ApiStatus.INTERNAL_ERROR, err.message || 'Error al procesar el prompt en Gemini'));
        }
    }

}

export const geminiController = new GeminiController();
