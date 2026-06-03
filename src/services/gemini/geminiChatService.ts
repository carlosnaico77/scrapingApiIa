import TurndownService from 'turndown';
import { GeminiHelpers } from './geminiHelpers.js';
import { navigatorService } from '../servicesNavegator.js';

export class GeminiChatService {
    private turndownService: TurndownService;

    constructor() {
        this.turndownService = new TurndownService({
            headingStyle: 'atx',
            codeBlockStyle: 'fenced'
        });

        this.turndownService.escape = (text) => text;

        this.turndownService.addRule('codeBlocks', {
            filter: ['pre'],
            replacement: (content, node) => {
                const element = node as HTMLElement;
                const codeText = element.textContent || '';
                return `\n\`\`\`\n${codeText.trim()}\n\`\`\`\n`;
            }
        });
    }

    async sendPrompt(prompt: string, conversationId?: string): Promise<{ markdown: string, textoPlano: string }> {
        const page = navigatorService.getPaginaPorProveedor("gemini");

        if (!page) {
            throw new Error('El navegador no está activo o no hay página disponible');
        }

        // Navegar a la conversación indicada (o nueva si no viene ID)
        await GeminiHelpers.navegarAConversacion(page, conversationId);

        // Cerrar modo imagen si está activo
        await GeminiHelpers.cerrarModoImagen(page);

        // Configurar editor
        await GeminiHelpers.configurarEditor(page, prompt, 20);

        // Obtener contador inicial
        const initialResponsesCount = await GeminiHelpers.obtenerContadorRespuestas(page);

        // Enviar prompt
        await GeminiHelpers.enviarPrompt(page);

        // Esperar respuesta completa
        await GeminiHelpers.esperarRespuestaCompleta(page, initialResponsesCount, 120000);

        // Obtener última respuesta
        const result = await GeminiHelpers.obtenerUltimaRespuesta(page);

        // Procesar resultado usando turndown directamente
        const htmlCrudo = await result.text.innerHTML();
        const resultadoMarkdown = this.turndownService.turndown(htmlCrudo).trim();
        const resultadoTextoPlano = (await result.text.innerText()).trim();

        return {
            textoPlano: resultadoTextoPlano,
            markdown: resultadoMarkdown

        };
    }
}

export const geminiChatService = new GeminiChatService();



