// src/services/suppliers/gemini/geminiServices.ts
import { geminiChatService } from './geminiChatService.js';
import { geminiModelService } from './geminiModelService.js';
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

    public async sendPrompt(prompt: string) {
        return await geminiChatService.sendPrompt(prompt);
    }

    public async createImage(prompt: string) {
        return await geminiChatService.crearImagen(prompt);
    }
}

export const geminiService = new GeminiService();