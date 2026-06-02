import { Router } from "express";
import { geminiController } from "../../controller/gemini/geminiController.js";
import { validate } from "../../middlewares/validate.js";
import { SelectModelSchema, SendPromptSchema } from "../../schemas/gemini/geminiSchemas.js";
import multer from 'multer';
import { geminiChatService } from "../../services/gemini /geminiChatService.js";

const upload = multer({ storage: multer.memoryStorage() });

class GeminiRouter {
    public readonly router = Router();

    constructor() {
        this.iniciarRutas();
    }

    private iniciarRutas() {
        this.router.get("/models", geminiController.listModels);
        this.router.post("/models/select", validate(SelectModelSchema), geminiController.changeModel);
        this.router.post("/chat", validate(SendPromptSchema), geminiController.chat);
        this.router.post("/create-image", validate(SendPromptSchema), geminiController.crearImagen);




        this.router.post('/analizar-imagen', upload.single('imagen'), async (req, res) => {
            try {
                const prompt = req.body.prompt; // El texto opcional (ej: "Extrae el texto de esta factura")
                const file = req.file;           // Aquí multer guarda la información del archivo

                if (!file) {
                    return res.status(400).json({
                        success: false,
                        message: 'No se ha proporcionado ninguna imagen en la petición.'
                    });
                }

                const resultadoChat = await geminiChatService.analizarImagen(
                    file.buffer,
                    file.mimetype,
                    file.originalname,
                    prompt
                );

                res.status(200).json({
                    success: true,
                    message: 'Flujo completado en el navegador.',
                    resultado: resultadoChat
                });

            } catch (error: any) {
                res.status(500).json({ success: false, error: error.message });
            }
        });
    }
}

// Exportamos directamente la instancia del router de Express listo para usarse
export const geminiRouter = new GeminiRouter().router;