import { Router } from "express";
import { geminiController } from "../../controller/gemini/geminiController.js";
import { validate } from "../../middlewares/validate.js";
import { SelectModelSchema, SendPromptSchema } from "../../schemas/gemini/geminiSchemas.js";
import multer from 'multer';

const upload = multer({ storage: multer.memoryStorage() });

class GeminiRouter {
    public readonly router = Router();

    constructor() {
        this.iniciarRutas();
    }

    private iniciarRutas() {
        this.router.get("/models", geminiController.listModels);
        this.router.get("/conversations", geminiController.listConversations);
        this.router.post("/models/select", validate(SelectModelSchema), geminiController.changeModel);
        this.router.post("/chat", validate(SendPromptSchema), geminiController.chat);
        this.router.post("/create-image", validate(SendPromptSchema), geminiController.crearImagen);
        this.router.post("/analyze-image", upload.single('imagen'), geminiController.analizarImagen);
        this.router.post("/generate-image-from-image", upload.single('imagen'), geminiController.generarImagenDesdeImagen);
    }
}

// Exportamos directamente la instancia del router de Express listo para usarse
export const geminiRouter = new GeminiRouter().router;