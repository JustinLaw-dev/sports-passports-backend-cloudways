import { Controller, Get, Query } from '@nestjs/common';
import { WooCommerceService } from './woocommerce.service';

@Controller('products') // Your endpoint path
export class WooCommerceController {
  constructor(private readonly wcService: WooCommerceService) {}

  @Get()
  async getProducts(
    @Query('page') page = '1',
    @Query('perPage') perPage = '10',
  ) {
    return this.wcService.getProducts(Number(page), Number(perPage));
  }
}
