import type { Page } from 'playwright';
import { GeminiSelectors } from '../../maps/gemini/geminiSelectors.js';
import { redisService } from '../redisService.js';

export interface GeminiConversation {
    id: string;
    title: string;
}

export class GeminiConversationService {
    /**
     * Extrae todas las conversaciones del historial, scrolleando hasta el final
     * y las guarda en Redis.
     */
    public async extraerYCachearConversaciones(page: Page): Promise<void> {
        // Verificar si ya tenemos los datos en caché para no hacer scroll innecesario
        const cached = await redisService.getCache<GeminiConversation[]>('gemini:conversations');
        if (cached) {
            return;
        }

        // Asegurarnos de que hay al menos una conversación visible
        const linksLocator = page.locator(GeminiSelectors.Conversations.ItemLink);
        
        try {
            await linksLocator.first().waitFor({ state: 'attached', timeout: 10000 });
        } catch (error) {
            console.log('[Gemini] No se encontraron conversaciones en el historial.');
            await redisService.setCache('gemini:conversations', [], 3600); // Guardar vacío
            return;
        }

        let previousCount = 0;
        let currentCount = await linksLocator.count();
        let retries = 0;
        const maxRetries = 3;

        // Bucle de Scroll Infinito
        while (retries < maxRetries) {
            // Ir al último elemento visible para forzar la carga
            const lastLink = linksLocator.nth(currentCount - 1);
            await lastLink.scrollIntoViewIfNeeded();

            // Esperar un momento a ver si aparece el spinner de carga
            await page.waitForTimeout(1000);
            
            const spinner = page.locator(GeminiSelectors.Conversations.LoadingSpinner);
            if (await spinner.count() > 0) {
                // Esperar a que el spinner desaparezca
                await spinner.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
            }

            // Volver a contar
            previousCount = currentCount;
            currentCount = await linksLocator.count();

            if (currentCount === previousCount) {
                // Si la cantidad no cambió, sumamos un intento
                retries++;
                await page.waitForTimeout(1000); // Esperar un poco más por si la red está lenta
            } else {
                // Si cargaron más, reiniciamos intentos
                retries = 0;
            }
        }

        // Extraer los datos
        const allLinks = await linksLocator.all();
        const conversations: GeminiConversation[] = [];

        for (const link of allLinks) {
            const href = await link.getAttribute('href'); // e.g., /app/9a2839c7ea31cb5d
            const titleLocator = link.locator(GeminiSelectors.Conversations.Title);
            const title = await titleLocator.count() > 0 ? await titleLocator.first().innerText() : 'Sin título';

            if (href) {
                const idMatch = href.match(/\/app\/([a-zA-Z0-9]+)/);
                if (idMatch && idMatch[1]) {
                    conversations.push({
                        id: idMatch[1],
                        title: title.trim()
                    });
                }
            }
        }

        // Guardar en Redis por 1 hora
        await redisService.setCache('gemini:conversations', conversations, 3600);
    }

    /**
     * Devuelve el historial de conversaciones desde la caché de Redis
     */
    public async getConversations(): Promise<GeminiConversation[]> {
        const cached = await redisService.getCache<GeminiConversation[]>('gemini:conversations');
        return cached || [];
    }
}

export const geminiConversationService = new GeminiConversationService();
