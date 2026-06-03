import { miApp } from "./app.js";
import { redisService } from "./services/redisService.js";

async function start() {
    await redisService.connect();
    await redisService.deleteCache('gemini:models');
    await redisService.deleteCache('gemini:conversations');
    
    miApp.iniciarServer();
}

start().catch(err => {
    console.error(err);
    process.exit(1);
});
