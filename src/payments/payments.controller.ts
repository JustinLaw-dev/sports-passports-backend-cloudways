// src/woo/woo.controller.ts
import {
  Controller,
  Post,
  Body,
  Headers as NestHeaders,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create-new-order')
  async createNewOrder(
    @Body()
    body: {
      cart: any[];
      customer: any;
      metadata?: Record<string, any>;
    },
  ) {
    try {
      const order = await this.paymentsService.createNewOrder(
        body.cart,
        body.customer,
        body.metadata,
      );
      return {
        order_id: order.order_id,
        order_key: order.order_key,
        pay_link: order.pay_link,
      };
    } catch (err: any) {
      console.error(
        'Woo order creation failed:',
        err.response?.data || err.message,
      );
      throw new HttpException(
        'Failed to create draft order',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Post('webhook')
  async handleWebhook(
    @Body() body: any,
    @NestHeaders('x-wc-webhook-signature') signature: string,
  ) {
    // Optional: verify webhook signature
    // if (!verifySignature(body, signature)) throw new HttpException('Invalid signature', 400);

    const orderId = body.id;
    const status = body.status;

    console.log('Webhook received for order', orderId, 'status', status);
    // console.log(`Order #${orderId} body: ${body}`);

    if (status === 'processing' || status === 'completed') {
      // ✅ Payment completed
      console.log(`${orderId} completed: ${JSON.stringify(body, null, 2)}`);

      // Extract product_type from meta_data
      const productType =
        body.meta_data?.find((m: any) => m.key === 'product_type')?.value ??
        null;

      if (productType != null && productType === 'subscription') {
        console.log(
          'Subscription order detected — creating child subscription',
        );
        console.log('before subscription line items', body.line_items);
        try {
          const sub = await this.paymentsService.createSubscriptionOrder(
            body.customer_id,
            body,
            body.line_items,
            body.billing,
            body.metadata || {},
            orderId, // Pass parent Woo order ID to link
          );

          // unify response field to pay_link for frontend
          return {
            received: true,
            parent_id: orderId,
            pay_link: sub.pay_link,
            subscription_id: sub.subscription_id,
            total: sub.total,
          };
        } catch (err: any) {
          console.error(
            'Subscription creation failed:',
            err.response?.data || err.message,
          );
          throw new HttpException(
            'Failed to create subscription',
            HttpStatus.BAD_REQUEST,
          );
        }
      }
    }

    return { received: true };
  }
}
