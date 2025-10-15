import { Injectable, NotFoundException } from '@nestjs/common';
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

    // Fetch products (only the fields you need)
    const productRequests = items.map((item) =>
      axios.get(`${this.baseUrl}/products/${item.productId}`, {
        auth: { username: this.username, password: this.password },
        params: {
          fields: 'id,name,price', // 🚀 request only essential data
        },
      }),
    );

    const responses = await Promise.all(productRequests);
    const products = responses.map((r) => r.data);

    const cartItems: CartResponseItem[] = items.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product)
        throw new NotFoundException(`Product ${item.productId} not found`);

      const price = parseFloat(product.price);
      const total = price * item.quantity;

      return {
        productId: product.id,
        name: product.name,
        quantity: item.quantity,
        unitPrice: price,
        total,
        image: product.images?.[0]?.src || undefined,
        playerId: item.playerId,
        playerName: item.playerName,
      };
    });

    const subtotal = cartItems.reduce((sum, i) => sum + i.total, 0);

    return { items: cartItems, subtotal };
  }
}
