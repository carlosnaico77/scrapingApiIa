
import type {Page} from 'playwright';

export interface IBaseAIService {
    name: string;
    baseUrl: string;
    init(page: Page): Promise<void>;
}