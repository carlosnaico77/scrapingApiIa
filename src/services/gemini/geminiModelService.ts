// src/services/suppliers/gemini/geminiModelService.ts
import { navigatorService } from '../servicesNavegator.js';
import { redisService } from '../redisService.js';
import { geminiConversationService } from './geminiConversationService.js';
import { GeminiSelectors } from '../../maps/gemini/geminiSelectors.js';
import type { Page } from 'playwright'; // <-- Importación del tipo Page necesaria

export class GeminiModelService {

    /**
     * Verifica si el menú de modelos desplegable en el DOM está abierto, de lo contrario lo abre.
     */
    private async abrirMenu(page: Page): Promise<void> {
        const isOpen = await page.locator(GeminiSelectors.Menu.ModelItems).first().isVisible().catch(() => false);
        if (!isOpen) {
            const menuButton = page.locator(GeminiSelectors.Menu.Button).first();
            await menuButton.click();
            await page.waitForSelector(GeminiSelectors.Menu.ModelItems, { state: 'visible', timeout: 5000 });
        }
    }

    /**
     * Interactúa de forma física con el DOM para cambiar el modelo actual.
     */
    private async cambiarModelo(page: Page, modelName: string): Promise<void> {
        await this.abrirMenu(page);

        const disponibles: string[] = await page.$$eval(
            GeminiSelectors.Menu.ModelItems,
            (els: Element[], selectores: typeof GeminiSelectors.Menu) =>
                els.map(el => el.querySelector(selectores.ModelLabel)?.textContent?.trim() || ''),
            GeminiSelectors.Menu
        );

        if (!disponibles.includes(modelName)) {
            await page.keyboard.press('Escape');
            throw new Error(`Modelo '${modelName}' no encontrado. Disponibles: ${disponibles.join(', ')}`);
        }

        await page.locator(`${GeminiSelectors.Menu.ModelItems} ${GeminiSelectors.Menu.ModelLabel}:text-is("${modelName}")`).click();
        await page.waitForTimeout(500);
    }

    /**
     * Interactúa de forma física con el DOM para cambiar el nivel de pensamiento (Thinking Level).
     */
    private async cambiarNivelPensamiento(page: Page, thinkingLevelName: string): Promise<void> {
        await this.abrirMenu(page);

        const thinkingItem = page.locator(GeminiSelectors.Menu.ThinkingLevelHoverItem);
        if (await thinkingItem.count() === 0) {
            await page.keyboard.press('Escape');
            throw new Error('El modelo actual no tiene niveles de pensamiento disponibles');
        }

        await thinkingItem.hover();
        await page.waitForTimeout(500);

        const disponibles: string[] = await page.$$eval(
            GeminiSelectors.Menu.ThinkingLevelItems, // <-- Corregido para mapear el contenedor correcto
            (els: Element[], selectores: typeof GeminiSelectors.Menu) =>
                els.map(el => el.querySelector(selectores.ModelLabel)?.textContent?.trim() || ''),
            GeminiSelectors.Menu
        );

        if (!disponibles.includes(thinkingLevelName)) {
            await page.keyboard.press('Escape');
            throw new Error(`Nivel '${thinkingLevelName}' no encontrado. Disponibles: ${disponibles.join(', ')}`);
        }

        await page.locator(`${GeminiSelectors.Menu.ThinkingLevelItems} ${GeminiSelectors.Menu.ModelLabel}:text-is("${thinkingLevelName}")`).click();
        await page.waitForTimeout(500);
    }

    /**
     * Obtiene los modelos y niveles de pensamiento disponibles, controlando la caché con Redis.
     */
    public async getAvailableModels(pageOption?: Page): Promise<{ models: any[], thinkingLevels: any[] }> {
        const CACHE_KEY = 'gemini:models';

        // Intentamos recuperar de la caché primero
        const cached = await redisService.getCache<{ models: any[], thinkingLevels: any[] }>(CACHE_KEY);
        if (cached) {
            return cached;
        }

        // Pedimos la pestaña asignada específicamente a Gemini
        const page = pageOption || navigatorService.getPaginaPorProveedor('gemini');

        if (!page) {
            throw new Error('La pestaña automatizada de Gemini no está lista o no fue inicializada');
        }

        const menuButton = page.locator(GeminiSelectors.Menu.Button).first();
        await this.abrirMenu(page);

        // CORREGIDO: Tipado estricto para evitar herencias implícitas de any
        const models = await page.$$eval(
            GeminiSelectors.Menu.ModelItems,
            (elementos: HTMLElement[], selectores: typeof GeminiSelectors.Menu) => {
                return elementos.map(el => ({
                    name: el.querySelector(selectores.ModelLabel)?.textContent?.trim() || '',
                    description: el.querySelector(selectores.ModelSublabel)?.textContent?.trim() || '',
                    isActive: el.classList.contains('selected')
                }));
            },
            GeminiSelectors.Menu
        );

        const thinkingItem = page.locator(GeminiSelectors.Menu.ThinkingLevelHoverItem);
        if (await thinkingItem.count() > 0) {
            await thinkingItem.hover();
            await page.waitForTimeout(500);
        }

        // CORREGIDO: Tipado estricto para evitar herencias implícitas de any
        const thinkingLevels = await page.$$eval(
            GeminiSelectors.Menu.ThinkingLevelItems,
            (elementos: HTMLElement[], selectores: typeof GeminiSelectors.Menu) => {
                return elementos.map(el => ({
                    name: el.querySelector(selectores.ModelLabel)?.textContent?.trim() || '',
                    description: el.querySelector(selectores.ModelSublabel)?.textContent?.trim() || '',
                    isActive: el.classList.contains('selected')
                }));
            },
            GeminiSelectors.Menu
        );

        // Cerramos el menú volviendo a presionar el botón base
        await menuButton.click();

        const result = { models, thinkingLevels };
        await redisService.setCache(CACHE_KEY, result, 3600);
        return result;
    }

    /**
     * Coordina si es necesario aplicar un cambio de modelo o nivel en base al estado actual.
     */
    public async setModel(modelName?: string, thinkingLevelName?: string): Promise<void> {
        const page = navigatorService.getPaginaPorProveedor('gemini');
        if (!page) {
            throw new Error('La pestaña automatizada de Gemini no está lista o no fue inicializada');
        }

        const currentData = await this.getAvailableModels();
        const activeModel = currentData.models.find(m => m.isActive)?.name;
        const activeLevel = currentData.thinkingLevels.find(l => l.isActive)?.name;

        const needsModelChange = modelName && modelName !== activeModel;
        const needsLevelChange = thinkingLevelName && thinkingLevelName !== activeLevel;

        if (!needsModelChange && !needsLevelChange) {
            return; // Ya está configurado tal cual se pide
        }

        if (needsModelChange) {
            await this.cambiarModelo(page, modelName);
        }

        if (needsLevelChange) {
            await this.cambiarNivelPensamiento(page, thinkingLevelName!);
        }

        await redisService.deleteCache('gemini:models');
        await this.getAvailableModels();
    }

    /**
     * Verifica si el panel lateral está colapsado. Si lo está, hace clic
     * en el botón de la chispa (sparkle) para desplegarlo.
     */
    public async asegurarPanelAbierto(page: Page): Promise<void> {
        const isCollapsed = await page.locator(GeminiSelectors.Sidenav.CollapsedContainer).count() > 0;

        if (isCollapsed) {
            const expandButton = page.locator(GeminiSelectors.Sidenav.SparkleToggleButton);

            await expandButton.waitFor({ state: 'visible', timeout: 5000 });
            await expandButton.click();

            await page.waitForSelector(GeminiSelectors.Sidenav.ExpandedContainer, { timeout: 5000 });
        }

        // Una vez que sabemos que el panel está abierto, extraemos el historial
        await geminiConversationService.extraerYCachearConversaciones(page);
    }



}

export const geminiModelService = new GeminiModelService();