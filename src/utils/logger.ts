import colors from 'colors/safe.js';

export const logger = {
    info: (msg: string) => console.log(colors.cyan(`ℹ ${msg}`)),
    success: (msg: string) => console.log(colors.green(`✅ ${msg}`)),
    warn: (msg: string) => console.log(colors.yellow(`⚠️ ${msg}`)),
    error: (msg: string) => console.error(colors.red(`❌ ${msg}`)),
    
    // Logs específicos del servidor
    server: (msg: string) => console.log('\n' + colors.bold(colors.black(colors.bgGreen(' SERVIDOR '))) + ' ' + colors.green(msg)),
    
    // Logs específicos de Redis
    redis: (msg: string) => console.log(colors.bold(colors.magenta('[Redis]')) + ' ' + colors.magenta(msg)),
    
    // Logs específicos del Navegador/Playwright
    browser: (msg: string) => console.log(colors.bold(colors.blue('[Navegador]')) + ' ' + colors.blue(msg)),
    
    // Logs de los Proveedores (ej: Gemini)
    providerConfig: (provider: string) => console.log(colors.blue(`🔗 Configurando proveedor: `) + colors.bold(colors.white(provider))),
    providerReady: (provider: string) => console.log(colors.green(`✅ ${provider} listo para usar`)),
    
    // Banner de inicio estilo Client Services
    printBanner: (config: {
        version: string,
        redisStatus: string,
        headlessMode: boolean,
        port: string | number,
        env: string,
        providers: string[]
    }) => {
        const pad = (str: string, length: number = 18) => str.padEnd(length);

        console.log('\n' + colors.gray('─────────────────────────────────────────────────────────────────'));
        console.log('🚀 ' + colors.bold(colors.black(colors.bgCyan(' MULTI API IA '))) + '  ' + colors.cyan(`v${config.version}`));
        console.log(colors.gray('─────────────────────────────────────────────────────────────────'));
        
        console.log(`📡 ` + colors.green(pad('Redis Server:')) + colors.yellow(config.redisStatus));
        console.log(`🌐 ` + colors.green(pad('Navegador Mode:')) + colors.yellow(config.headlessMode ? 'Headless (Invisible)' : 'Visible (Con UI)'));
        console.log(`🔌 ` + colors.green(pad('Puerto API:')) + colors.white(config.port.toString()));
        console.log(`🛠️  ` + colors.green(pad('Entorno:')) + colors.yellow(config.env));
        
        if (config.providers && config.providers.length > 0) {
            console.log(`🤖 ` + colors.green(pad('Proveedores:')) + colors.cyan(config.providers.join(', ')));
        }
        
        console.log(colors.gray('─────────────────────────────────────────────────────────────────\n'));
    }
};
