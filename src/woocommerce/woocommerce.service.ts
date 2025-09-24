import { Injectable, HttpException } from '@nestjs/common';

@Injectable()
export class WooCommerceService {
  private baseUrl = process.env.WC_API_URL;
  private ck = process.env.WC_CONSUMER_KEY;
  private cs = process.env.WC_CONSUMER_SECRET;

  async getProducts(page = 1, perPage = 10) {
    const url = `${this.baseUrl}/wp-json/wc/v3/products?page=${page}&per_page=${perPage}&consumer_key=${this.ck}&consumer_secret=${this.cs}`;

    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new HttpException(
          `WooCommerce API error: ${res.statusText}`,
          res.status,
        );
      }
      return await res.json();
    } catch (err) {
      console.error('Error fetching products:', err);
      throw new HttpException('Failed to fetch products', 500);
    }
  }
}
