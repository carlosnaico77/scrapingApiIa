import { geminiModelService } from './geminiModelService.js';
import { geminiChatService } from './geminiChatService.js';

export const geminiService = {
    getAvailableModels: () => geminiModelService.getAvailableModels(),
    setModel: (modelName?: string, thinkingLevelName?: string) => geminiModelService.setModel(modelName, thinkingLevelName),
    sendPrompt: (prompt: string) => geminiChatService.sendPrompt(prompt),
};
