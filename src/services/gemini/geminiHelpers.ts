import type { Page } from 'playwright';
import { GeminiSelectors } from '../../maps/gemini/geminiSelectors.js';

export class GeminiHelpers {

    /**
     * Navega a una conversación específica o a una nueva conversación.
     * Si conversationId está presente, navega a /app/{id}.
     * Si está vacío o undefined, navega a /app (nueva conversación).
     * Solo navega si la URL actual es diferente a la destino.
     */
    public static async navegarAConversacion(page: Page, conversationId?: string): Promise<void> {
        const baseUrl = process.env.URLGEMINI 
        const targetUrl = conversationId 
            ? `${baseUrl}/${conversationId}`
            : baseUrl;

        const currentUrl = page.url();

        // Solo navegar si la URL actual no coincide con el destino
        if (!currentUrl.includes(targetUrl)) {
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
            await page.waitForTimeout(2000);
        }
    }

    /**
     * Obtiene el ID de la conversación actual basado en la URL
     */
    public static obtenerIdConversacionActual(page: Page): string | undefined {
        const url = page.url();
        const match = url.match(/\/app\/([a-zA-Z0-9]+)/);
        return match ? match[1] : undefined;
    }

    /**
     * Verifica si el modo imagen está activo y lo cierra si es necesario
     */
    public static async cerrarModoImagen(page: Page): Promise<void> {
        const activeDrawerButton = page.locator(GeminiSelectors.Drawer.ActiveDrawerButton);
        
        try {
            const isImageModeActive = await activeDrawerButton.isVisible({ timeout: 2000 }).catch(() => false);

            if (isImageModeActive) {
                await activeDrawerButton.hover();
                await page.waitForTimeout(300);

                const closeIcon = activeDrawerButton.locator(GeminiSelectors.Uploader.CloseIcon);
                await closeIcon.click();

                await page.waitForTimeout(500);
            }
        } catch (error) {
            console.error("No se pudo verificar o cerrar el modo imagen:", error);
        }
    }

    /**
     * Configura el editor de texto: hace click, limpia y escribe el prompt
     */
    public static async configurarEditor(
        page: Page,
        prompt: string,
        delay: number = 20
    ): Promise<void> {
        const inputEditor = page.locator(GeminiSelectors.Chat.InputEditor);

        await inputEditor.click();
        await inputEditor.fill('');
        await inputEditor.pressSequentially(prompt, { delay });
    }

    /**
     * Espera a que una respuesta se genere completamente
     */
    public static async esperarRespuestaCompleta(
        page: Page,
        initialResponsesCount: number,
        timeout: number = 120000
    ): Promise<void> {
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
            { timeout }
        );
    }

    /**
     * Obtiene el contenedor de la última respuesta
     */
    public static async obtenerUltimaRespuesta(
        page: Page
    ): Promise<{ container: any; text: any }> {
        const allResponseContainers = await page.locator(GeminiSelectors.Response.Container).all();

        if (allResponseContainers.length === 0) {
            throw new Error('No se encontró ninguna respuesta de Gemini en el DOM');
        }

        const lastContainer = allResponseContainers[allResponseContainers.length - 1]!;
        const textPanel = lastContainer.locator(GeminiSelectors.Response.Text);

        return { container: lastContainer, text: textPanel };
    }

    /**
     * Envía el prompt haciendo click en el botón de envío
     */
    public static async enviarPrompt(page: Page): Promise<void> {
        const sendButton = page.locator(GeminiSelectors.Chat.SendButton);
        await sendButton.waitFor({ state: 'visible', timeout: 5000 });
        await sendButton.click();
    }

    /**
     * Espera a que un elemento esté completamente cargado (para imágenes)
     */
    public static async esperarImagenCompleta(
        page: Page,
        initialResponsesCount: number,
        timeout: number = 120000
    ): Promise<void> {
        await page.waitForFunction(
            (args: { containerSel: string; feedbackSel: string; imagesSel: string; initialCount: number }) => {
                const allContainers = document.querySelectorAll(args.containerSel);
                if (allContainers.length <= args.initialCount) return false;

                const lastContainer = allContainers[allContainers.length - 1];
                if (!lastContainer) return false;

                const feedbackButtons = lastContainer.querySelector(args.feedbackSel);
                if (!feedbackButtons) return false;

                const imgElement = lastContainer.querySelector(args.imagesSel) as HTMLImageElement | null;
                if (!imgElement) return false;

                const hasValidSrc = imgElement.src && imgElement.src !== '' && !imgElement.src.includes('about:blank');
                const isImageFullyLoaded = imgElement.complete && imgElement.naturalWidth > 0;

                return hasValidSrc && isImageFullyLoaded;
            },
            {
                containerSel: GeminiSelectors.Response.Container,
                feedbackSel: GeminiSelectors.Response.FeedbackButton,
                imagesSel: GeminiSelectors.Response.Images,
                initialCount: initialResponsesCount,
            },
            { timeout }
        );
    }

    /**
     * Activa el modo imagen si no está activo
     */
    public static async activarModoImagen(page: Page): Promise<void> {
        const toolsMenuButton = page.locator(GeminiSelectors.Tools.MenuButton);
        const createImageOption = page.locator(GeminiSelectors.Tools.CreateImageOption);
        const activeDrawerButton = page.locator(GeminiSelectors.Drawer.ActiveDrawerButton);

        const isImageModeActive = await activeDrawerButton.isVisible().catch(() => false);

        if (!isImageModeActive) {
            await toolsMenuButton.waitFor({ state: 'visible', timeout: 5000 });
            await toolsMenuButton.click();

            await createImageOption.waitFor({ state: 'visible', timeout: 5000 });
            await createImageOption.click();
        }
    }

    /**
     * Obtiene el número actual de respuestas en el chat
     */
    public static async obtenerContadorRespuestas(page: Page): Promise<number> {
        return await page.locator(GeminiSelectors.Response.Container).count();
    }

    /**
     * Espera a que se cargue un archivo adjunto
     */
    public static async esperarCargaArchivo(page: Page, timeout: number = 30000): Promise<void> {
        const attachmentLoading = page.locator(GeminiSelectors.Chat.AttachmentLoading);
        await attachmentLoading.waitFor({ state: 'detached', timeout }).catch(() => {});
    }

    /**
     * Simula pegar una imagen en el editor
     */
    public static async pegarImagenEnEditor(
        page: Page,
        base64Image: string,
        mimetype: string,
        nombreArchivo: string
    ): Promise<void> {
        const inputEditor = page.locator(GeminiSelectors.Chat.InputEditor);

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
    }
}
