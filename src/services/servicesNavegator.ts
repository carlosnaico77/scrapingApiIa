// src/services/servicesNavegator.ts
import path from "node:path";
import fs from "node:fs";
import { chromium, type BrowserContext, type Page } from "playwright";
import type {IBaseAIService} from "../types/providertypes.js"
import { geminiService } from "./gemini/geminiServices.js";
import { logger } from "../utils/logger.js";

export class NavigatorService {
    private context: BrowserContext | null = null;
    private activePages: Map<string, Page> = new Map();
    private providers: IBaseAIService[] = [];
    private _estaActivo: boolean = false;

    constructor(providers: IBaseAIService[]) {
        this.providers = providers;
    }

    private getUserProfilePath(): string {
        const profilePath = path.join(process.cwd(), ".browser-profile");
        if (!fs.existsSync(profilePath)) {
            fs.mkdirSync(profilePath, { recursive: true });
        }
        return profilePath;
    }

    public async iniciar(): Promise<void> {
        if (this.context) return;

        try {
            logger.info('🌐 Iniciando navegador...');
            const profilePath = this.getUserProfilePath();

            this.context = await chromium.launchPersistentContext(profilePath, {
                headless: process.env.HEADLESS_MODE === 'true',
                args: [
                    "--disable-blink-features=AutomationControlled",
                    "--start-maximized",
                ], 
                permissions: ['clipboard-read', 'clipboard-write'],
                viewport: null,
                locale: "es-ES",
            });

            for (const provider of this.providers) {
                try {
                    logger.info(`🔗 Configurando proveedor: ${provider.name}`);
                    
                    const page = await this.context.newPage();
                    await page.goto(provider.baseUrl, { waitUntil: "domcontentloaded" });
                    
                    await provider.init(page);
                    
                    this.activePages.set(provider.name, page);
                    logger.info(`✅ ${provider.name} listo para usar`);
                } catch (err) {
                    logger.error(`Error configurando ${provider.name}: ${err}`);
                }
            }

            this.context.pages().forEach(p => {
                if (p.url() === "about:blank") p.close().catch(() => {});
            });
            this._estaActivo = true;
        } catch (err) {
            logger.error(`Error crítico al iniciar el navegador: ${err}`);
            throw err;
        }
    }

    public getPaginaPorProveedor(providerName: string): Page | null {
        return this.activePages.get(providerName) ?? null;
    }

    public async cerrar(): Promise<void> {
        if (this.context) {
            await this.context.close();
            this.context = null;
            this.activePages.clear();
            this._estaActivo = false;
            logger.info('🛑 Navegador y proveedores cerrados');
        }
    }

    public get estaActivo(): boolean {
        return this._estaActivo;
    }
}

export const navigatorService = new NavigatorService([
    geminiService
]);