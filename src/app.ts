import express from "express";
import morgan from "morgan";
import { navigatorService } from "./services/servicesNavegator.js";
import { apiRouter } from "./router/index.js";
import { redisService } from "./services/redisService.js";
import { queueMiddleware } from "./middlewares/queueMiddleware.js";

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
        const server1 = this.app.listen(PORT, () => {
            console.log(`\n🚀 Servidor arriba y escuchando en puerto http://localhost:${PORT}`);

            const shutdown = async (): Promise<void> => {
                try {
                    if (navigatorService.estaActivo) {
                        await navigatorService.cerrar();
                    }
                    await redisService.disconnect();
                    console.log('[Redis] Conexión cerrada');
                } catch (err) {
                    console.error(err);
                }

                server1.close(() => {
                    process.exit(0);
                });
            };

            process.on('SIGTERM', shutdown);
            process.on('SIGINT', shutdown);

            navigatorService.iniciar().catch(err => {
                console.error(err);
            });
        });
    }
}

export const miApp = new apps();
