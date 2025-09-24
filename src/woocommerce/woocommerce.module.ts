import { Module } from '@nestjs/common';
import { WooCommerceService } from './woocommerce.service';
import { WooCommerceController } from './woocommerce.controller';

@Module({
  controllers: [WooCommerceController],
  providers: [WooCommerceService],
})
export class WooCommerceModule {}
