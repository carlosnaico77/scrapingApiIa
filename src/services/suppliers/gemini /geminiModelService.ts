import { navigatorService } from '../../servicesNavegator.js';
import { redisService } from '../../redisService.js';
import { GeminiSelectors } from '../../../maps/geminiSelectors.js';


export class GeminiModelService {

    /**
     * Chequea el estado del panel lateral y lo abre si está cerrado
     * @returns true si el panel está abierto después del chequeo, false si no se pudo abrir
     */
   
    async getAvailableModels(): Promise<{ models: any[], thinkingLevels: any[] }> {
        const CACHE_KEY = 'gemini:models';

        const cached = await redisService.getCache<{ models: any[], thinkingLevels: any[] }>(CACHE_KEY);
        if (cached) {
            return cached;
        }

        const page = navigatorService.getPaginaActiva();

        if (!page) {
            throw new Error('El navegador no está activo o no hay página disponible');
        }

        const menuButton = page.locator(GeminiSelectors.Menu.Button).first();

        await this.abrirMenu(page);

        const models = await page.$$eval(GeminiSelectors.Menu.ModelItems, (elementos, selectores) => {
            return elementos.map(el => ({
                name: el.querySelector(selectores.ModelLabel)?.textContent?.trim() || '',
                description: el.querySelector(selectores.ModelSublabel)?.textContent?.trim() || '',
                isActive: el.classList.contains('selected')
            }));
        }, GeminiSelectors.Menu);

        const thinkingItem = page.locator(GeminiSelectors.Menu.ThinkingLevelHoverItem);
        if (await thinkingItem.count() > 0) {
            await thinkingItem.hover();
            await page.waitForTimeout(500);
        }

        const thinkingLevels = await page.$$eval(GeminiSelectors.Menu.ThinkingLevelItems, (elementos, selectores) => {
            return elementos.map(el => ({
                name: el.querySelector(selectores.ModelLabel)?.textContent?.trim() || '',
                description: el.querySelector(selectores.ModelSublabel)?.textContent?.trim() || '',
                isActive: el.classList.contains('selected')
            }));
        }, GeminiSelectors.Menu);

        await menuButton.click();

        const result = { models, thinkingLevels };
        await redisService.setCache(CACHE_KEY, result, 3600);

        return result;
    }

    async setModel(modelName?: string, thinkingLevelName?: string): Promise<void> {
        const page = navigatorService.getPaginaActiva();

        if (!page) {
            throw new Error('El navegador no está activo o no hay página disponible');
        }

        const currentData = await this.getAvailableModels();
        const activeModel = currentData.models.find(m => m.isActive)?.name;
        const activeLevel = currentData.thinkingLevels.find(l => l.isActive)?.name;

        const needsModelChange = modelName && modelName !== activeModel;
        const needsLevelChange = thinkingLevelName && thinkingLevelName !== activeLevel;

        if (!needsModelChange && !needsLevelChange) {
            return;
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

    private async cambiarModelo(page: import('playwright').Page, modelName: string): Promise<void> {
        

        await this.abrirMenu(page);

        const disponibles: string[] = await page.$$eval(
            GeminiSelectors.Menu.ModelItems,
            (els, selectores) => els.map(el => el.querySelector(selectores.ModelLabel)?.textContent?.trim() || ''),
            GeminiSelectors.Menu
        );

        if (!disponibles.includes(modelName)) {
            await page.keyboard.press('Escape');
            throw new Error(`Modelo '${modelName}' no encontrado. Disponibles: ${disponibles.join(', ')}`);
        }

        await page.locator(`${GeminiSelectors.Menu.ModelItems} ${GeminiSelectors.Menu.ModelLabel}:text-is("${modelName}")`).click();
        await page.waitForTimeout(500);
    }

    private async cambiarNivelPensamiento(page: import('playwright').Page, thinkingLevelName: string): Promise<void> {
        
        await this.abrirMenu(page);

        const thinkingItem = page.locator(GeminiSelectors.Menu.ThinkingLevelHoverItem);
        if (await thinkingItem.count() === 0) {
            await page.keyboard.press('Escape');
            throw new Error('El modelo actual no tiene niveles de pensamiento disponibles');
        }

        await thinkingItem.hover();
        await page.waitForTimeout(500);

        const disponibles: string[] = await page.$$eval(
            GeminiSelectors.Menu.ThinkingLevelItems,
            (els, selectores) => els.map(el => el.querySelector(selectores.ModelLabel)?.textContent?.trim() || ''),
            GeminiSelectors.Menu
        );

        if (!disponibles.includes(thinkingLevelName)) {
            await page.keyboard.press('Escape');
            throw new Error(`Nivel '${thinkingLevelName}' no encontrado. Disponibles: ${disponibles.join(', ')}`);
        }

        await page.locator(`${GeminiSelectors.Menu.ThinkingLevelItems} ${GeminiSelectors.Menu.ModelLabel}:text-is("${thinkingLevelName}")`).click();
        await page.waitForTimeout(500);
    }

    private async abrirMenu(page: import('playwright').Page): Promise<void> {
        
        const isOpen = await page.locator(GeminiSelectors.Menu.ModelItems).first().isVisible().catch(() => false);

        if (!isOpen) {
            const menuButton = page.locator(GeminiSelectors.Menu.Button).first();
            await menuButton.click();
            await page.waitForSelector(GeminiSelectors.Menu.ModelItems, { state: 'visible', timeout: 5000 });
        }
    }
}

export const geminiModelService = new GeminiModelService();
