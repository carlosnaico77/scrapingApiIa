import { GeminiSelectors } from '../../maps/gemini/geminiSelectors.js';
import TurndownService from 'turndown';
import { navigatorService } from '../servicesNavegator.js';
import type { Page } from 'playwright';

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

        const page = navigatorService.getPaginaPorProveedor("gemini")

        if (!page) {
            throw new Error('El navegador no está activo o no hay página disponible');
        }

        // --- NUEVA LÓGICA CON HOVER: Quitar modo imagen si está activo ---
        const activeDrawerButton = page.locator(GeminiSelectors.Drawer.ActiveDrawerButton);
        try {
            // Comprobamos si el contenedor del modo imagen está visible
            const isImageModeActive = await activeDrawerButton.isVisible({ timeout: 2000 }).catch(() => false);

            if (isImageModeActive) {
                console.log("🧹 Modo imagen activo detectado. Aplicando hover para revelar la 'x'...");

                // 1. Nos posicionamos encima del componente para que aparezca el botón de cerrar
                await activeDrawerButton.hover();
                await page.waitForTimeout(300); // Pequeña pausa para que la animación/estilo se aplique

                // 2. Buscamos el botón interno que tiene el aria-label o la etiqueta de cierre y hacemos clic
                const closeIcon = activeDrawerButton.locator('mat-icon[data-mat-icon-name="close"]');
                await closeIcon.click();

                console.log("✨ Modo imagen cerrado correctamente.");
                // Esperamos un momento breve a que el DOM se actualice y el input quede limpio
                await page.waitForTimeout(500);
            }
        } catch (error) {
            console.log("No se pudo cerrar el drawer de imágenes:", error);
        }
        // ------------------------------------------------------------------

        const inputEditor = page.locator(GeminiSelectors.Chat.InputEditor);

        await inputEditor.click();

        await inputEditor.fill('');

        await inputEditor.pressSequentially(prompt, { delay: 20 });

        const initialResponsesCount = await page.locator(GeminiSelectors.Response.Container).count();

        const sendButton = page.locator(GeminiSelectors.Chat.SendButton);

        // Esperamos un máximo de 5 segundos a que el botón sea visible y esté habilitado
        await sendButton.waitFor({ state: 'visible', timeout: 5000 });

        // Hacemos clic en el botón para enviar el prompt a Gemini
        await sendButton.click();

        // page.waitForFunction se queda vigilando el DOM hasta que la función retorne 'true' o pasen 2 minutos (120000ms)
        await page.waitForFunction(
            (args: { containerSel: string; actionSel: string; initialCount: number }) => {

                const allContainers = document.querySelectorAll(args.containerSel);


                if (allContainers.length <= args.initialCount) return false;


                const lastContainer = allContainers[allContainers.length - 1];
                if (!lastContainer) return false;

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

    /**
 * Inicia el flujo para crear/subir herramientas haciendo clic seguro en el botón (+).
 * Permite recibir la página de forma opcional para pruebas durante la inicialización (init).
 */
    /**
  * Flujo completo para abrir las herramientas y activar la opción "Crear imagen".
  * Inmune a variaciones de idioma.
  */
    /**
     * Flujo completo para crear una imagen en Gemini, esperar de forma segura a que se genere,
     * y retornar los bytes físicos del resultado (Buffer) listos para enviar por el API.
     */
    async crearImagen(prompt: string, pageOption?: Page): Promise<Buffer[]> {
        const page = pageOption || navigatorService.getPaginaPorProveedor('gemini');
        if (!page) {
            throw new Error('La pestaña automatizada de Gemini no está lista o no fue inicializada');
        }

        const toolsMenuButton = page.locator(GeminiSelectors.Tools.MenuButton);
        const createImageOption = page.locator(GeminiSelectors.Tools.CreateImageOption);
        const inputEditor = page.locator(GeminiSelectors.Chat.InputEditor);
        const sendButton = page.locator(GeminiSelectors.Chat.SendButton);

        const activeDrawerButton = page.locator(GeminiSelectors.Drawer.ActiveDrawerButton);

        try {
            const isImageModeActive = await activeDrawerButton.isVisible().catch(() => false);

            if (!isImageModeActive) {
                await toolsMenuButton.waitFor({ state: 'visible', timeout: 5000 });
                await toolsMenuButton.click();

                await createImageOption.waitFor({ state: 'visible', timeout: 5000 });
                await createImageOption.click();
            }

            const initialResponsesCount = await page.locator(GeminiSelectors.Response.Container).count();

            await inputEditor.click();
            await inputEditor.fill('');
            await inputEditor.pressSequentially(prompt, { delay: 20 });

            await sendButton.waitFor({ state: 'visible', timeout: 5000 });
            await sendButton.click();

            await page.waitForFunction(
                (args) => {
                    const allContainers = document.querySelectorAll(args.containerSel);
                    if (allContainers.length <= args.initialCount) return false;

                    const lastContainer = allContainers[allContainers.length - 1];
                    if (!lastContainer) return false;

                    const feedbackButtons = lastContainer.querySelector('[data-test-id="thumb-up-button"]');
                    if (!feedbackButtons) return false;

                    const imgElement = lastContainer.querySelector('img') as HTMLImageElement | null;
                    if (!imgElement) return false;

                    const hasValidSrc = imgElement.src && imgElement.src !== '' && !imgElement.src.includes('about:blank');

                    const isImageFullyLoaded = imgElement.complete && imgElement.naturalWidth > 0;

                    return hasValidSrc && isImageFullyLoaded;
                },
                {
                    containerSel: GeminiSelectors.Response.Container,
                    initialCount: initialResponsesCount,
                },
                { timeout: 120000 }
            );

            const allResponseContainers = await page.locator(GeminiSelectors.Response.Container).all();

            const lastContainer = allResponseContainers[allResponseContainers.length - 1];
            if (!lastContainer) {
                throw new Error('No se encontró el contenedor de respuesta esperado en el DOM');
            }

            const imagesLocator = lastContainer.locator('img');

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
     * Toma una imagen en memoria (Buffer), la monta simulando un evento de pegado (Ctrl+V)
     * en el editor enriquecido de Gemini, envía el prompt y espera de forma segura 
     * a que se genere la respuesta de texto (análisis).
     */
    async analizarImagen(imagenBuffer: Buffer, mimetype: string, nombreArchivo: string, prompt?: string): Promise<{ markdown: string, textoPlano: string }> {
        
        const page = navigatorService.getPaginaPorProveedor('gemini');
        
        if (!page) {
            throw new Error('La pestaña automatizada de Gemini no está lista o no fue inicializada');
        }

        // ==================================================================
        // PASO OBLIGATORIO: Asegurar que NO esté activo el modo Crear Imagen
        // ==================================================================
        const activeDrawerButton = page.locator(GeminiSelectors.Drawer.ActiveDrawerButton);
        try {
            const isImageModeActive = await activeDrawerButton.isVisible({ timeout: 2000 }).catch(() => false);

            if (isImageModeActive) {
                console.log("🧹 Modo imagen (drawer) activo detectado en analizarImagen. Cerrándolo...");
                await activeDrawerButton.hover();
                await page.waitForTimeout(300);

                const closeIcon = activeDrawerButton.locator('mat-icon[data-mat-icon-name="close"]');
                await closeIcon.click();

                console.log("✨ Drawer de imágenes cerrado con éxito.");
                await page.waitForTimeout(500);
            }
        } catch (error) {
            console.log("No se pudo verificar o cerrar el drawer de imágenes:", error);
        }

        // ==================================================================
        // PASO ACTIVACIÓN: Asegurar el foco en el editor para recibir el evento
        // ==================================================================
        const inputEditor = page.locator(GeminiSelectors.Chat.InputEditor);
        await inputEditor.click();
        await page.waitForTimeout(300);

        // Guardamos el contador inicial de respuestas ANTES de enviar
        const initialResponsesCount = await page.locator(GeminiSelectors.Response.Container).count();

        // ==================================================================
        // PASO 2: Convertir Buffer a Base64 y simular el EVENTO DE PEGAR (Ctrl+V)
        // ==================================================================
        console.log(`🤖 Preparando inyección de la imagen: "${nombreArchivo}" vía evento de portapapeles...`);
        
        const base64Image = imagenBuffer.toString('base64');

        await inputEditor.evaluate(async (element, args) => {
            const response = await fetch(`data:${args.mimetype};base64,${args.base64}`);
            const blob = await response.blob();
            
            const file = new File([blob], args.nombre, { type: args.mimetype });

            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);

            const pasteEvent = new ClipboardEvent('paste', {
                bubbles: true,
                cancelable: true,
                clipboardData: dataTransfer
            });

            element.dispatchEvent(pasteEvent);
        }, { base64: base64Image, mimetype, nombre: nombreArchivo });

        console.log("⏳ Esperando a que la imagen aparezca en el editor...");
        // 1. Primero nos aseguramos de que el contenedor de la preview se haya insertado en el DOM
        const previewLocator = page.locator('uploader-file-preview');
        await previewLocator.waitFor({ state: 'attached', timeout: 5000 });

        console.log("🔄 Imagen detectada. Esperando a que termine de cargarse al servidor de Gemini...");
        // 2. Esperamos de forma inteligente a que desaparezca el estado 'loading' o el spinner
        const attachmentLoading = page.locator(GeminiSelectors.Chat.AttachmentLoading);
        
        // .waitFor({ state: 'detached' }) se cumple SOLAMENTE cuando el spinner deja de existir en el DOM
        await attachmentLoading.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {
            console.log("⚠️ Advertencia: El indicador de carga tardó demasiado, continuando con el flujo...");
        });

        console.log("✨ ¡Imagen cargada por completo y lista!");
        // ==================================================================
        // PASO 3: Si el usuario envió un prompt de texto, escribirlo
        // ==================================================================
        if (prompt && prompt.trim() !== '') {
            console.log(`✍️ Escribiendo el prompt complementario: "${prompt}"`);
            await inputEditor.pressSequentially(prompt, { delay: 20 });
        } else {
            // Si no hay prompt, mandamos un espacio o un texto por defecto para activar el botón de envío
            console.log(`✍️ No se detectó prompt. Escribiendo instrucción por defecto...`);
            await inputEditor.pressSequentially("Analiza esta imagen", { delay: 20 });
        }

        // ==================================================================
        // PASO 4: Envío seguro y sincronización del DOM
        // ==================================================================
        const sendButton = page.locator(GeminiSelectors.Chat.SendButton);

        // Esperamos un máximo de 5 segundos a que el botón de envío reaccione, sea visible y esté listo
        await sendButton.waitFor({ state: 'visible', timeout: 5000 });
        await sendButton.click();

        console.log("🚀 Petición enviada. Esperando que Gemini genere el análisis de la imagen (Máx 2 min)...");

        // Vigilamos que aparezca el nuevo contenedor de respuesta con sus ActionButtons
        await page.waitForFunction(
            (args: { containerSel: string; actionSel: string; initialCount: number }) => {
                const allContainers = document.querySelectorAll(args.containerSel);

                if (allContainers.length <= args.initialCount) return false;

                const lastContainer = allContainers[allContainers.length - 1];
                if (!lastContainer) return false;

                return lastContainer.querySelector(args.actionSel) !== null;
            },
            {
                containerSel: GeminiSelectors.Response.Container,
                actionSel: GeminiSelectors.Response.ActionButtons,
                initialCount: initialResponsesCount,
            },
            { timeout: 120000 } // Tiempo límite de espera: 2 minutos
        );

        // ==================================================================
        // PASO 5: Extracción y parsing del resultado
        // ==================================================================
        const allResponseContainers = await page.locator(GeminiSelectors.Response.Container).all();

        if (allResponseContainers.length === 0) {
            throw new Error('No se encontró ninguna respuesta de Gemini en el DOM');
        }

        const lastContainer = allResponseContainers[allResponseContainers.length - 1]!;
        const textPanel = lastContainer.locator(GeminiSelectors.Response.Text);

        const htmlCrudo = await textPanel.innerHTML();
        const resultadoMarkdown = this.turndownService.turndown(htmlCrudo).trim();
        const resultadoTextoPlano = (await textPanel.innerText()).trim();

        console.log("🎯 Análisis extraído exitosamente.");

        return {
            markdown: resultadoMarkdown,
            textoPlano: resultadoTextoPlano,
        };
    }
}
export const geminiChatService = new GeminiChatService();