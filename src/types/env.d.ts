

declare global {
    namespace NodeJS {
        interface ProcessEnv {
            PORT: string;
            URLGEMINI:string
        }
    }
}

export { };