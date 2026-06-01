export interface IApiResponse<T extends object | unknown[] = Record<string, unknown>> {
  success: boolean;
  status: string;
  message: string;
  data: T;
}

export const ApiStatus = {
  OK: 'ok',
  CREATED: 'created',
  VALIDATION_ERROR: 'validation_error',
  NOT_FOUND: 'not_found',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
  INTERNAL_ERROR: 'internal_error',
  RATE_LIMIT_EXCEEDED: 'rate_limit_exceeded',
} as const;

export type ApiStatusValue = typeof ApiStatus[keyof typeof ApiStatus];

export function okResponse<T extends object | unknown[]>(
  data: T,
  message: string = 'Operación exitosa',
  status: string = ApiStatus.OK
): IApiResponse<T> {
  return { success: true, status, message, data };
}

export function failResponse<T extends object | unknown[]>(
  status: ApiStatusValue,
  message: string = 'Error en la operación',
  data: T = {} as T
): IApiResponse<T> {
  return { success: false, status, message, data };
}
