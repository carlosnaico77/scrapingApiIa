import path from "node:path";
import fs from "node:fs";
import { chromium, type BrowserContext, type Page } from "playwright";

export class NavigatorService {

    private context: BrowserContext | null = null;

    private getUserProfilePath(): string {
        const profilePath = path.join(process.cwd(), ".browser-profile");
        if (!fs.existsSync(profilePath)) {
            fs.mkdirSync(profilePath, { recursive: true });
        }
        return profilePath;
    }


    async iniciar(): Promise<void> {
        if (this.context) return;

        const profilePath = this.getUserProfilePath();

        this.context = await chromium.launchPersistentContext(profilePath, {
            headless: false,
            args: [
                "--disable-blink-features=AutomationControlled",
                "--start-maximized",
            ], 
            permissions: ['clipboard-read', 'clipboard-write'],

            viewport: null,
            locale: "es-ES",

        });

        console.log("🌐 Navegador iniciado con perfil persistente.");
    }


    async nuevaPagina(url: string): Promise<Page | null> {
        try {
            if (!this.context) {
                await this.iniciar();
            }

            const paginasExistentes = this.context!.pages();
            const paginaBlanco = paginasExistentes.find((p) => p.url() === "about:blank");

            const page = paginaBlanco ?? await this.context!.newPage();
            await page.goto(url, { waitUntil: "domcontentloaded" });
            return page;
        } catch (err) {
            console.error("❌ Error al abrir el navegador:", err);
            return null;
        }
    }

    async cerrar(): Promise<void> {
        if (this.context) {
            await this.context.close();
            this.context = null;
            console.log("🛑 Navegador cerrado correctamente.");
        }
    }

    getPaginaActiva(): Page | null {
        if (!this.context) return null;
        const paginas = this.context.pages();
        const paginaValida = paginas.find((p) => p.url() !== "about:blank");
        return paginaValida ?? paginas[0] ?? null;
    }

    get estaActivo(): boolean {
        return this.context !== null;
    }
}

export const navigatorService = new NavigatorService();
