import { createClient, type RedisClientType } from 'redis';

class RedisService {
    private client: RedisClientType;
    private isConnected: boolean = false;

    constructor() {
        this.client = createClient({
            url: process.env.REDIS_URL || 'redis://localhost:6379'
        });

        this.client.on('error', (err) => console.error(err));
        this.client.on('connect', () => console.log('🟢 Conectado a Redis'));
    }

    async connect(): Promise<void> {
        if (!this.isConnected) {
            await this.client.connect();
            this.isConnected = true;
        }
    }

    async disconnect(): Promise<void> {
        if (this.isConnected) {
            await this.client.disconnect();
            this.isConnected = false;
        }
    }

    async setCache(key: string, value: any, ttlSeconds: number): Promise<void> {
        if (!this.isConnected) return;
        const stringValue = JSON.stringify(value);
        await this.client.setEx(key, ttlSeconds, stringValue);
    }

    async getCache<T>(key: string): Promise<T | null> {
        if (!this.isConnected) return null;
        const value = await this.client.get(key);
        if (!value) return null;
        return JSON.parse(value) as T;
    }

    async deleteCache(key: string): Promise<void> {
        if (!this.isConnected) return;
        await this.client.del(key);
    }
}

export const redisService = new RedisService();
