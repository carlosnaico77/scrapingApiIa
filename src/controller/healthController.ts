
import packageJson from '../../package.json' with { type: "json" };
import type { Request, Response, NextFunction } from 'express';
import { okResponse } from '../types/apiResponse.js';
import { healthService } from '../services/healthService.js';

export class HealthController {

    public check = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            
            const tiempoActivo = healthService.getUptimeFormatted();
            const data = {
                name: packageJson.name,
                version: packageJson.version,
                uptime: tiempoActivo
            };
            res.status(200).json(okResponse(data, 'Servidor operativo'));
        } catch (err) {
            next(err);
        }
    }
}

export const healthController = new HealthController();
