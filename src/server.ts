import { miApp } from "./app.js";
import { redisService } from "./services/redisService.js";

async function start() {
    await redisService.connect();
    await redisService.deleteCache('gemini:models');
    
    miApp.iniciarServer();
}

start().catch(err => {
    console.error("❌ Error fatal al arrancar:", err);
    process.exit(1);
});
