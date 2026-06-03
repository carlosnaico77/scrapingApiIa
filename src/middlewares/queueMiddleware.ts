import type { Request, Response, NextFunction } from 'express';

class RequestQueue {
    private isProcessing = false;
    private queue: Array<() => void> = [];

    public enqueue(req: Request, res: Response, next: NextFunction) {
        // Si no está habilitado, pasamos directamente
        if (process.env.SINGLE_REQUEST_MODE !== 'true') {
            return next();
        }

        const task = () => {
            this.isProcessing = true;
            
            // Interceptar cuando la respuesta termine (ya sea con éxito o error/cierre)
            const onComplete = () => {
                res.removeListener('finish', onComplete);
                res.removeListener('close', onComplete);
                this.isProcessing = false;
                this.processNext();
            };

            res.on('finish', onComplete);
            res.on('close', onComplete);

            next();
        };

        this.queue.push(task);

        // Si no hay ninguna petición procesándose, iniciamos la siguiente
        if (!this.isProcessing) {
            this.processNext();
        }
    }

    private processNext() {
        if (this.queue.length > 0) {
            const nextTask = this.queue.shift();
            if (nextTask) {
                nextTask();
            }
        }
    }
}

const requestQueue = new RequestQueue();

export const queueMiddleware = (req: Request, res: Response, next: NextFunction) => {
    requestQueue.enqueue(req, res, next);
};
