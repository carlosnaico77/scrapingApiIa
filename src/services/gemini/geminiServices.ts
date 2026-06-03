// src/services/suppliers/gemini/geminiServices.ts
import { geminiChatService } from './geminiChatService.js';
import { geminiModelService } from './geminiModelService.js';
import { geminiImageService } from './geminiImageService.js';
import { geminiConversationService } from './geminiConversationService.js';
import { navigatorService } from '../servicesNavegator.js';
import { GeminiHelpers } from './geminiHelpers.js';
import { redisService } from '../redisService.js';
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

    public async sendPrompt(prompt: string, conversationId?: string) {
        const respuesta = await geminiChatService.sendPrompt(prompt, conversationId);
        
        const page = navigatorService.getPaginaPorProveedor('gemini');
        const finalConversationId = page ? GeminiHelpers.obtenerIdConversacionActual(page) : undefined;
        
        if (!conversationId) {
            await redisService.deleteCache('gemini:conversations');
        }

        return { respuesta, conversationId: finalConversationId };
    }

    public async createImage(prompt: string, conversationId?: string) {
        const imagenesBuffers = await geminiImageService.crearImagen(prompt, conversationId);
        
        const page = navigatorService.getPaginaPorProveedor('gemini');
        const finalConversationId = page ? GeminiHelpers.obtenerIdConversacionActual(page) : undefined;
        
        if (!conversationId) {
            await redisService.deleteCache('gemini:conversations');
        }

        return { imagenesBuffers, conversationId: finalConversationId };
    }

    public async analyzeImage(imagenBuffer: Buffer,
        mimetype: string,
        nombreArchivo: string,
        prompt?: string,
        conversationId?: string
    ) {
        const resultado = await geminiImageService.analizarImagen(
            imagenBuffer,
            mimetype,
            nombreArchivo,
            prompt,
            conversationId
        );

        const page = navigatorService.getPaginaPorProveedor('gemini');
        const finalConversationId = page ? GeminiHelpers.obtenerIdConversacionActual(page) : undefined;
        
        if (!conversationId) {
            await redisService.deleteCache('gemini:conversations');
        }

        return { resultado, conversationId: finalConversationId };
    }

    public async generateImageFromImage(
        imagenBuffer: Buffer,
        mimetype: string,
        nombreArchivo: string,
        prompt: string,
        conversationId?: string
    ) {
        const imagenesBuffers = await geminiImageService.generarImagenDesdeImagen(
            imagenBuffer,
            mimetype,
            nombreArchivo,
            prompt,
            conversationId
        );

        const page = navigatorService.getPaginaPorProveedor('gemini');
        const finalConversationId = page ? GeminiHelpers.obtenerIdConversacionActual(page) : undefined;
        
        if (!conversationId) {
            await redisService.deleteCache('gemini:conversations');
        }

        return { imagenesBuffers, conversationId: finalConversationId };
    }
}

export const geminiService = new GeminiService();