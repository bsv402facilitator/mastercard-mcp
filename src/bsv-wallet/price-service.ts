import axios from 'axios';
import { BSVPriceData } from './types.js';

export class BSVPriceService {
  private cache: { price: number; timestamp: number } | null = null;
  private cacheTTL: number;
  private apiKey?: string;

  constructor() {
    this.cacheTTL = parseInt(process.env.BSV_PRICE_CACHE_TTL || '60000', 10);
    this.apiKey = process.env.COINGECKO_API_KEY;
  }

  async getBSVPrice(): Promise<number> {
    // Verificar cache
    if (this.cache && Date.now() - this.cache.timestamp < this.cacheTTL) {
      console.error(`[BSV Price] Usando precio en cache: $${this.cache.price}`);
      return this.cache.price;
    }

    try {
      const url = this.apiKey
        ? `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin-sv&vs_currencies=usd&x_cg_demo_api_key=${this.apiKey}`
        : 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin-sv&vs_currencies=usd';

      const response = await axios.get(url, { timeout: 5000 });
      const price = response.data['bitcoin-sv']?.usd;

      if (!price || typeof price !== 'number' || price <= 0) {
        throw new Error('Precio inválido recibido de CoinGecko');
      }

      // Actualizar cache
      this.cache = { price, timestamp: Date.now() };
      console.error(`[BSV Price] Precio actualizado: $${price}`);

      return price;

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      console.error(`[BSV Price] Fallo al obtener precio: ${errorMsg}`);
      throw new Error(`API de precio BSV falló: ${errorMsg}`);
    }
  }

  async getPriceWithMetadata(): Promise<BSVPriceData> {
    const wasFromCache = this.cache !== null && Date.now() - this.cache.timestamp < this.cacheTTL;
    const price = await this.getBSVPrice();

    return {
      bsvUsdPrice: price,
      source: wasFromCache ? 'cache' : 'coingecko',
      timestamp: new Date().toISOString(),
    };
  }
}
