import express from "express";
import morgan from "morgan";
import { routerApis } from "./router/router.js";
import { navigatorService } from "./services/servicesNavegator.js";

class apps {

    private readonly app = express();

    constructor() {
        this.configurarMiddlewares();
        this.configurarRutas();
    }

    private configurarMiddlewares() {
        this.app.use(express.json());
        this.app.use(morgan("dev"));
    }

    private configurarRutas() {
        this.app.use("/api", routerApis);
    }

    iniciarServer() {
        const PORT = process.env.PORT;
        const server1 = this.app.listen(PORT, () => {
            console.log(`\n🚀 ¡Servidor arriba y escuchando!`);
            console.log(`🔗 URL: http://localhost:${PORT}\n`);

            const shutdown = (): void => {
                console.log('\n[Server] Recibida señal de apagado...');
                server1.close(() => {
                    console.log('[Server] Conexiones cerradas. Saliendo.');
                    process.exit(0);
                });
                setTimeout(() => {
                    console.error('[Server] Forzando salida tras timeout.');
                    process.exit(1);
                }, 5000);
            };

            process.on('SIGTERM', shutdown);
            process.on('SIGINT', shutdown);

            navigatorService.nuevaPagina(process.env.URLGEMINI);
        });
    }
}

export const miApp = new apps();
