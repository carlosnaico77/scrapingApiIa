export class HealthService {

    public getUptimeFormatted(): string {
        const totalSegundos = process.uptime();

        const anos = Math.floor(totalSegundos / 31536000);
        const meses = Math.floor((totalSegundos % 31536000) / 2592000);
        const dias = Math.floor((totalSegundos % 2592000) / 86400);
        const horas = Math.floor((totalSegundos % 86400) / 3600);
        const minutos = Math.floor((totalSegundos % 3600) / 60);
        const segundos = Math.floor(totalSegundos % 60);

        let tiempoActivo = '';
        if (anos > 0) tiempoActivo += `${anos}a `;
        if (meses > 0) tiempoActivo += `${meses}m (meses) `;
        if (dias > 0) tiempoActivo += `${dias}d `;
        tiempoActivo += `${horas.toString().padStart(2, '0')}h ${minutos.toString().padStart(2, '0')}m ${segundos.toString().padStart(2, '0')}s`;

        return tiempoActivo;
    }
}

export const healthService = new HealthService();
