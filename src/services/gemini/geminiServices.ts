// src/services/suppliers/gemini/geminiServices.ts
import { geminiChatService } from './geminiChatService.js';
import { geminiModelService } from './geminiModelService.js';
import { geminiImageService } from './geminiImageService.js';
import { geminiConversationService } from './geminiConversationService.js';
import { navigatorService } from '../servicesNavegator.js';
import type { Page } from 'playwright';

export class GeminiService {
    public readonly name = 'gemini';
    public readonly baseUrl = 'https://gemini.google.com/app';

    public async init(page: Page): Promise<void> {
        await geminiModelService.getAvailableModels(page);
        await geminiModelService.asegurarPanelAbierto(page);
    }

    public async getAvailableModels() {
        return await geminiModelService.getAvailableModels();
    }

    public async setModel(modelName?: string, thinkingLevelName?: string) {
        return await geminiModelService.setModel(modelName, thinkingLevelName);
    }

    public async getConversations() {
        let conversations = await geminiConversationService.getConversations();
        
        
        if (!conversations || conversations.length === 0) {
            const page = navigatorService.getPaginaPorProveedor('gemini');
            if (page) {
                await geminiModelService.asegurarPanelAbierto(page);
                conversations = await geminiConversationService.getConversations();
            }
        }
        
        return conversations;
    }

    public async sendPrompt(prompt: string) {
        return await geminiChatService.sendPrompt(prompt);
    }

    public async createImage(prompt: string) {
        return await geminiImageService.crearImagen(prompt);
    }

    public async analyzeImage(imagenBuffer: Buffer,
        mimetype: string,
        nombreArchivo: string,
        prompt?: string
    ) {
        return await geminiImageService.analizarImagen(
            imagenBuffer,
            mimetype,
            nombreArchivo,
            prompt
        );
    }

    public async generateImageFromImage(
        imagenBuffer: Buffer,
        mimetype: string,
        nombreArchivo: string,
        prompt: string
    ) {
        return await geminiImageService.generarImagenDesdeImagen(
            imagenBuffer,
            mimetype,
            nombreArchivo,
            prompt
        );
    }
}

export const geminiService = new GeminiService();