import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { z, ZodError } from 'zod';
import { failResponse, ApiStatus } from '../types/apiResponse.js';

export function validate(
    schema: z.ZodSchema,
    target: 'body' | 'params' | 'query' = 'body'
): RequestHandler {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            schema.parse(req[target]);
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                const details = error.issues.map((e) => ({
                    path: e.path.join('.'),
                    message: e.message,
                }));

                res.status(400).json(
                    failResponse(
                        ApiStatus.VALIDATION_ERROR,
                        'Error de validación en los datos de entrada',
                        { errors: details }
                    )
                );
                return;
            }
            next(error);
        }
    };
}
