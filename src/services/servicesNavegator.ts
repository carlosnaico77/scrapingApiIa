// src/services/servicesNavegator.ts
import path from "node:path";
import fs from "node:fs";
import { chromium, type BrowserContext, type Page } from "playwright";
import type {IBaseAIService} from "../types/providertypes.js"
import { geminiService } from "./gemini/geminiServices.js";

export class NavigatorService {
    private context: BrowserContext | null = null;
    private activePages: Map<string, Page> = new Map();
    private providers: IBaseAIService[] = [];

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

        console.log('🌐 Navegador iniciado. Configurando proveedores...');

        for (const provider of this.providers) {
            try {
                const page = await this.context.newPage();
                console.log(`🔗 Configurando proveedor: ${provider.name}`);
                
                await page.goto(provider.baseUrl, { waitUntil: "domcontentloaded" });
                
                await provider.init(page);
                
                this.activePages.set(provider.name, page);
                console.log(`✅ ${provider.name} listo para usar\n`);
            } catch (err) {
                console.error(err);
            }
        }

        this.context.pages().forEach(p => {
            if (p.url() === "about:blank") p.close().catch(() => {});
        });
    }

    public getPaginaPorProveedor(providerName: string): Page | null {
        return this.activePages.get(providerName) ?? null;
    }

    public async cerrar(): Promise<void> {
        if (this.context) {
            await this.context.close();
            this.context = null;
            this.activePages.clear();
            console.log('🛑 Navegador y proveedores cerrados');
        }
    }

    public get estaActivo(): boolean {
        return this.context !== null;
    }
}

export const navigatorService = new NavigatorService([
    geminiService
]);