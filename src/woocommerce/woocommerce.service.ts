// src/woocommerce/woocommerce.service.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class WooCommerceService {
  private baseUrl = process.env.WC_API_URL; // e.g., https://wordpress-xxxx.cloudwaysapps.com/wp-json/wc/v3
  private consumerKey = process.env.WC_CONSUMER_KEY;
  private consumerSecret = process.env.WC_CONSUMER_SECRET;

  async getProducts(page = 1, perPage = 10, categorySlug?: string) {
    try {
      let url = `${this.baseUrl}/products?page=${page}&per_page=${perPage}`;
      if (categorySlug) url += `&category=${categorySlug}`;

      const auth = Buffer.from(
        `${this.consumerKey}:${this.consumerSecret}`,
      ).toString('base64');

      const res = await fetch(url, {
        headers: { Authorization: `Basic ${auth}` },
      });

      if (!res.ok) {
        const text = await res.text();
        console.error('WooCommerce API returned error:', res.status, text);
        throw new Error(`WooCommerce API error: ${res.status}`);
      }

      const products = await res.json();

      // Safe grouping by tag slug or name
      const grouped: { [key: string]: any[] } = {};

      products.forEach((p: any) => {
        if (!p.tags || p.tags.length === 0) {
          grouped['untagged'] = grouped['untagged'] || [];
          grouped['untagged'].push(p);
        } else {
          p.tags.forEach((tag: any) => {
            const key = tag.slug || tag.name || 'untagged';
            grouped[key] = grouped[key] || [];
            grouped[key].push(p);
          });
        }
      });

      return grouped;
    } catch (err) {
      console.error('Error fetching WooCommerce products:', err);
      throw new Error('Failed to fetch products from WooCommerce');
    }
  }
}
