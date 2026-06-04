import express from "express";
import morgan from "morgan";
import { navigatorService } from "./services/servicesNavegator.js";
import { apiRouter } from "./router/index.js";
import { redisService } from "./services/redisService.js";
import { queueMiddleware } from "./middlewares/queueMiddleware.js";
import { logger } from "./utils/logger.js";

class apps {

    private readonly app = express();

    constructor() {
        this.configurarMiddlewares();
        this.configurarRutas();
    }

    private configurarMiddlewares() {
        this.app.use(express.json());
        this.app.use(morgan("dev"));
        this.app.use(queueMiddleware);
    }

    private configurarRutas() {
        this.app.use("/api", apiRouter);
    }

    iniciarServer() {
        const PORT = process.env.PORT;
        const HOST = '0.0.0.0';
        const server1 = this.app.listen(Number(PORT),HOST,() => {
            // Se quitó el logger.server para usar el banner al final

            const shutdown = async (): Promise<void> => {
                try {
                    if (navigatorService.estaActivo) {
                        await navigatorService.cerrar();
                    }
                    await redisService.disconnect();
                    logger.redis('Conexión cerrada limpiamente');
                } catch (err: any) {
                    logger.error(`Error al cerrar: ${err.message}`);
                }

                server1.close(() => {
                    process.exit(0);
                });
            };

            process.on('SIGTERM', shutdown);
            process.on('SIGINT', shutdown);

            navigatorService.iniciar()
            .then(() => {
                logger.printBanner({
                    version: process.env.npm_package_version || '1.0.0',
                    redisStatus: 'Online',
                    headlessMode: process.env.HEADLESS_MODE === 'true',
                    port: PORT || 3500,
                    env: process.env.NODE_ENV || 'development',
                    providers: ['Gemini']
                });
            })
            .catch(err => {
                logger.error(`Error inicializando navegadores: ${err}`);
            });
        });
    }
}

export const miApp = new apps();
