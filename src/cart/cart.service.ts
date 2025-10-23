import { Injectable } from '@nestjs/common';
import axios from 'axios';

export interface CartItem {
  productId: number;
  quantity: number;
  playerId?: string;
  playerName?: string;
}

export interface CartResponseItem {
  productId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
  image?: string;
  playerId?: string;
  playerName?: string;
}

@Injectable()
export class CartService {
  private readonly baseUrl: string;
  private readonly username: string;
  private readonly password: string;

  constructor() {
    this.baseUrl = process.env.WC_API_URL!;
    this.username = process.env.WC_CONSUMER_KEY!;
    this.password = process.env.WC_CONSUMER_SECRET!;

    if (!this.baseUrl || !this.username || !this.password) {
      throw new Error(
        'WooCommerce API credentials missing in .env: WC_API_URL, WC_CONSUMER_KEY, WC_CONSUMER_SECRET must be set',
      );
    }
  }

  async buildCartFromWoo(
    items: CartItem[],
  ): Promise<{ items: CartResponseItem[]; subtotal: number }> {
    if (!items || items.length === 0) return { items: [], subtotal: 0 };

    try {
      // Fetch products safely
      const productRequests = items.map((item) =>
        axios
          .get(`${this.baseUrl}/products/${item.productId}`, {
            auth: { username: this.username, password: this.password },
          })
          .then((res) => res.data)
          .catch((err) => {
            console.error(
              `Failed to fetch product ${item.productId}:`,
              err.response?.data || err.message,
            );
            return null; // skip missing or failed products
          }),
      );

      const products = await Promise.all(productRequests);

      // Build cart items
      const cartItems: CartResponseItem[] = items
        .map((item) => {
          const product = products.find((p) => p && p.id === item.productId);
          if (!product) {
            console.warn(`Skipping missing product ${item.productId}`);
            return null; // skip if product not found
          }

          const price = parseFloat(product.price);
          const total = price * item.quantity;

          return {
            productId: product.id,
            name: product.name,
            quantity: item.quantity,
            unitPrice: price,
            total,
            image: product.images?.[0]?.src,
            playerId: item.playerId,
            playerName: item.playerName,
          };
        })
        .filter(Boolean) as CartResponseItem[];

      const subtotal = cartItems.reduce((sum, i) => sum + i.total, 0);

      return { items: cartItems, subtotal };
    } catch (err) {
      console.error('Failed to build cart from WooCommerce:', err.message);
      return { items: [], subtotal: 0 }; // return empty cart instead of crashing
    }
  }
}
