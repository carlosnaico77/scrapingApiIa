import { Router } from "express";
import { healthController } from "../controller/healthController.js";
import { geminiRouter } from "./gemini/geminiRouter.js";


class MasterRouter {
    public readonly router = Router();

    constructor() {
        this.iniciarRutasGlobales();
        this.iniciarRutasProveedores();
    }

    private iniciarRutasGlobales() {this.router.get("/health", healthController.check)}

    private iniciarRutasProveedores() {this.router.use("/gemini", geminiRouter)}

    
}

export const apiRouter = new MasterRouter().router;