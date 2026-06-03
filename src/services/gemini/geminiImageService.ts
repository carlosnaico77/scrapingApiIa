import TurndownService from 'turndown';
import type { Page } from 'playwright';
import { navigatorService } from '../servicesNavegator.js';
import { GeminiHelpers } from './geminiHelpers.js';
import { GeminiSelectors } from '../../maps/gemini/geminiSelectors.js';

export class GeminiImageService {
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

    /**
     * Crea imágenes en Gemini y captura los resultados como Buffers
     */
    async crearImagen(prompt: string, conversationId?: string, pageOption?: Page): Promise<Buffer[]> {
        const page = pageOption || navigatorService.getPaginaPorProveedor('gemini');

        if (!page) {
            throw new Error('La pestaña automatizada de Gemini no está lista o no fue inicializada');
        }

        try {
            // Navegar a la conversación indicada (o nueva si no viene ID)
            await GeminiHelpers.navegarAConversacion(page, conversationId);

            await GeminiHelpers.activarModoImagen(page);

            const initialResponsesCount = await GeminiHelpers.obtenerContadorRespuestas(page);

            await GeminiHelpers.configurarEditor(page, prompt, 20);
            await GeminiHelpers.enviarPrompt(page);

            await GeminiHelpers.esperarImagenCompleta(page, initialResponsesCount, 120000);

            const result = await GeminiHelpers.obtenerUltimaRespuesta(page);

            const imagesLocator = result.container.locator('img');

            await imagesLocator.first().waitFor({ state: 'attached', timeout: 10000 });
            await page.waitForTimeout(1000);

            const allImages = await imagesLocator.all();

            if (allImages.length === 0) {
                throw new Error('No se encontraron imágenes en la respuesta final');
            }

            const imagenesCapturadas: Buffer[] = [];

            for (const imgLocator of allImages) {
                const imgBuffer = await imgLocator.screenshot({ type: 'png' });
                imagenesCapturadas.push(imgBuffer);
            }

            return imagenesCapturadas;

        } catch (error: any) {
            throw new Error(`Fallo en crearImagen: ${error.message}`);
        }
    }

    /**
     * Analiza una imagen subida a Gemini
     */
    async analizarImagen(
        imagenBuffer: Buffer,
        mimetype: string,
        nombreArchivo: string,
        prompt?: string,
        conversationId?: string
    ): Promise<{ markdown: string, textoPlano: string }> {

        const page = navigatorService.getPaginaPorProveedor('gemini');

        if (!page) {
            throw new Error('La pestaña automatizada de Gemini no está lista o no fue inicializada');
        }

        // Navegar a la conversación indicada (o nueva si no viene ID)
        await GeminiHelpers.navegarAConversacion(page, conversationId);

        // Paso 1: Asegurar que NO esté activo el modo Crear Imagen
        await GeminiHelpers.cerrarModoImagen(page);

        // Paso 2: Configurar el editor
        const inputEditor = page.locator(GeminiSelectors.Chat.InputEditor);
        await inputEditor.click();
        await page.waitForTimeout(300);

        // Guardar contador inicial de respuestas
        const initialResponsesCount = await GeminiHelpers.obtenerContadorRespuestas(page);

        // Paso 3: Convertir y pegar imagen
        const base64Image = imagenBuffer.toString('base64');
        await GeminiHelpers.pegarImagenEnEditor(page, base64Image, mimetype, nombreArchivo);

        // Paso 4: Esperar carga de imagen
        const previewLocator = page.locator(GeminiSelectors.Uploader.Preview);
        await previewLocator.waitFor({ state: 'attached', timeout: 5000 });

        await GeminiHelpers.esperarCargaArchivo(page, 30000);

        // Re-enfocar el editor para asegurar que no se pierdan los primeros caracteres
        await page.waitForTimeout(500);
        await inputEditor.click();
        await page.waitForTimeout(500);

        // Paso 5: Escribir prompt complementario
        const promptFinal = prompt && prompt.trim() !== ''
            ? prompt
            : "Analiza esta imagen";

        await inputEditor.pressSequentially(promptFinal, { delay: 20 });

        // Paso 6: Enviar y esperar respuesta
        await GeminiHelpers.enviarPrompt(page);
        await GeminiHelpers.esperarRespuestaCompleta(page, initialResponsesCount, 120000);

        // Paso 7: Extraer resultado
        const result = await GeminiHelpers.obtenerUltimaRespuesta(page);

        // Procesar resultado usando turndown directamente
        const htmlCrudo = await result.text.innerHTML();
        const resultadoMarkdown = this.turndownService.turndown(htmlCrudo).trim();
        const resultadoTextoPlano = (await result.text.innerText()).trim();

        return {
            textoPlano: resultadoTextoPlano,
            markdown: resultadoMarkdown,
        };
    }

    /**
     * Genera o edita una imagen en Gemini basándose en una imagen de referencia
     */
    async generarImagenDesdeImagen(
        imagenBuffer: Buffer,
        mimetype: string,
        nombreArchivo: string,
        prompt: string,
        conversationId?: string
    ): Promise<Buffer[]> {

        const page = navigatorService.getPaginaPorProveedor('gemini');

        if (!page) {
            throw new Error('La pestaña automatizada de Gemini no está lista o no fue inicializada');
        }

        try {
            // Navegar a la conversación indicada (o nueva si no viene ID)
            await GeminiHelpers.navegarAConversacion(page, conversationId);

            // Paso 1: Asegurar que SÍ esté activo el modo Crear Imagen
            await GeminiHelpers.activarModoImagen(page);

            // Paso 2: Configurar el editor
            const inputEditor = page.locator(GeminiSelectors.Chat.InputEditor);
            await inputEditor.click();
            await page.waitForTimeout(300);

            // Guardar contador inicial de respuestas
            const initialResponsesCount = await GeminiHelpers.obtenerContadorRespuestas(page);

            // Paso 3: Convertir y pegar imagen
            const base64Image = imagenBuffer.toString('base64');
            await GeminiHelpers.pegarImagenEnEditor(page, base64Image, mimetype, nombreArchivo);

            // Paso 4: Esperar carga de imagen
            const previewLocator = page.locator(GeminiSelectors.Uploader.Preview);
            await previewLocator.waitFor({ state: 'attached', timeout: 5000 });

            await GeminiHelpers.esperarCargaArchivo(page, 30000);

            // Re-enfocar el editor para asegurar que no se pierdan los primeros caracteres
            await page.waitForTimeout(500);
            await inputEditor.click();
            await page.waitForTimeout(500);

            // Paso 5: Escribir prompt para la modificación/generación
            await inputEditor.pressSequentially(prompt, { delay: 20 });

            // Paso 6: Enviar y esperar respuesta de imágenes
            await GeminiHelpers.enviarPrompt(page);
            await GeminiHelpers.esperarImagenCompleta(page, initialResponsesCount, 120000);

            // Paso 7: Extraer resultado (capturar imágenes generadas)
            const result = await GeminiHelpers.obtenerUltimaRespuesta(page);
            const imagesLocator = result.container.locator('img');

            await imagesLocator.first().waitFor({ state: 'attached', timeout: 10000 });
            await page.waitForTimeout(1000);

            const allImages = await imagesLocator.all();

            if (allImages.length === 0) {
                throw new Error('No se encontraron imágenes en la respuesta final');
            }

            const imagenesCapturadas: Buffer[] = [];

            for (const imgLocator of allImages) {
                const imgBuffer = await imgLocator.screenshot({ type: 'png' });
                imagenesCapturadas.push(imgBuffer);
            }

            return imagenesCapturadas;

        } catch (error: any) {
            throw new Error(`Fallo en generarImagenDesdeImagen: ${error.message}`);
        }
    }
}

export const geminiImageService = new GeminiImageService();
