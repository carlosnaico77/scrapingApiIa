import { Router } from "express"
import { healthController } from "../controller/healthController.js"
import { geminiController } from "../controller/geminiController.js"
import { validate } from "../middlewares/validate.js"
import { SelectModelSchema, SendPromptSchema } from "../schemas/geminiSchemas.js"

class router {

    readonly router = Router()

    constructor() {
        this.iniciarRoot()
    }

    private iniciarRoot() {
        this.router.get("/health", healthController.check)
        this.router.get("/models", geminiController.listModels)
        this.router.post("/models/select", validate(SelectModelSchema), geminiController.changeModel)
        this.router.post("/chat", validate(SendPromptSchema), geminiController.chat);
        

    }


}

const routerApi = new router()

export const routerApis = routerApi.router