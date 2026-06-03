import { z } from 'zod';

export const SelectModelSchema = z.object({
    modelName: z
        .string()
        .trim()
        .min(1, 'El nombre del modelo no puede estar vacío')
        .optional(),

    thinkingLevelName: z
        .string()
        .trim()
        .min(1, 'El nivel de pensamiento no puede estar vacío')
        .optional(),
}).refine(
    (data) => data.modelName || data.thinkingLevelName,
    {
        message: 'Debe proveer al menos modelName o thinkingLevelName',
        path: ['modelName'],
    }
);

export type ISelectModelBody = z.infer<typeof SelectModelSchema>;

export const SendPromptSchema = z.object({
    prompt: z
        .string()
        .trim()
        .min(1, 'El prompt no puede estar vacío'),
    conversationId: z
        .string()
        .trim()
        .optional(),
});

export type ISendPromptBody = z.infer<typeof SendPromptSchema>;
