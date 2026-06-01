import { navigatorService } from '../../servicesNavegator.js';
import { GeminiSelectors } from '../../../maps/geminiSelectors.js';
import TurndownService from 'turndown';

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

  
    async sendPrompt(prompt: string): Promise<{ markdown: string, textoPlano: string }> {
        const page = navigatorService.getPaginaActiva();
        if (!page) {
            throw new Error('El navegador no está activo o no hay página disponible');
        }

        const inputEditor = page.locator(GeminiSelectors.Chat.InputEditor);
        await inputEditor.click();
        await inputEditor.fill('');
        await inputEditor.pressSequentially(prompt, { delay: 20 });
        
        const initialResponsesCount = await page.locator(GeminiSelectors.Response.Container).count();
        
        const sendButton = page.locator(GeminiSelectors.Chat.SendButton);

        // Esperamos un máximo de 5 segundos a que el botón sea visible y esté habilitado (aria-disabled="false")
        await sendButton.waitFor({ state: 'visible', timeout: 5000 });

        // Hacemos clic en el botón para enviar el prompt a Gemini
        await sendButton.click();

        // 5. BLOQUE DE ESPERA CRÍTICO (Ejecutado dentro del navegador web)
        // page.waitForFunction se queda vigilando el DOM hasta que la función retorne 'true' o pasen 2 minutos (120000ms)
        await page.waitForFunction(
            (args: { containerSel: string; actionSel: string; initialCount: number }) => {
               
                const allContainers = document.querySelectorAll(args.containerSel);

                
                if (allContainers.length <= args.initialCount) return false;

               
                const lastContainer = allContainers[allContainers.length - 1];
                if (!lastContainer) return false;

                // Buscamos los botones de acción (Like, Dislike, Copiar, etc.) dentro de este último contenedor.
                // Como Gemini los renderiza SOLAMENTE cuando termina de escribir todo el texto,
                // si el querySelector no es null, significa que la respuesta está COMPLETA. Retornamos true.
                return lastContainer.querySelector(args.actionSel) !== null;
            },
            // Estos son los argumentos que le inyectamos a la función de arriba desde Node.js
            {
                containerSel: GeminiSelectors.Response.Container,
                actionSel: GeminiSelectors.Response.ActionButtons,
                initialCount: initialResponsesCount,
            },
            { timeout: 120000 } // Tiempo límite de espera: 2 minutos
        );

        
        const allResponseContainers = await page.locator(GeminiSelectors.Response.Container).all();

      
        if (allResponseContainers.length === 0) {
            throw new Error('No se encontró ninguna respuesta de Gemini en el DOM');
        }

        
        const lastContainer = allResponseContainers[allResponseContainers.length - 1]!;
        const textPanel = lastContainer.locator(GeminiSelectors.Response.Text);
        
        const htmlCrudo = await textPanel.innerHTML();
        const resultadoMarkdown = this.turndownService.turndown(htmlCrudo).trim();

        const resultadoTextoPlano = (await textPanel.innerText()).trim();

        return {
            markdown: resultadoMarkdown,
            textoPlano: resultadoTextoPlano,
        };
    }
}

export const geminiChatService = new GeminiChatService();