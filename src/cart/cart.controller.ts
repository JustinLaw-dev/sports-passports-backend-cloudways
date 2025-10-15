import { Body, Controller, Post } from '@nestjs/common';
import { CartService, CartResponseItem, CartItem } from './cart.service';

interface CartItemDto {
  productId: string;
  quantity: number;
}

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post('details')
  async getCartDetails(
    @Body() body: { items: CartItem[] },
  ): Promise<{ items: CartResponseItem[]; subtotal: number }> {
    return this.cartService.buildCartFromWoo(body.items);
  }
}
