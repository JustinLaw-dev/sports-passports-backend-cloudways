// src/woocommerce/woocommerce.controller.ts
import { Controller, Get, Query } from '@nestjs/common';
import { WooCommerceService } from './woocommerce.service';

@Controller('products')
export class WooCommerceController {
  constructor(private readonly wcService: WooCommerceService) {}

  @Get()
  async getProducts(
    @Query('page') page = '1',
    @Query('perPage') perPage = '10',
    @Query('category') category?: string,
  ) {
    return this.wcService.getProducts(Number(page), Number(perPage), category);
  }
}
