

declare global {
    namespace NodeJS {
        interface ProcessEnv {
            PORT: string;
            URLGEMINI: string;
            REDIS_URL: string;
            HEADLESS_MODE: string;
            SINGLE_REQUEST_MODE: string;
        }
    }
}

export { };