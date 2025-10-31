import {
  Controller,
  Post,
  Body,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import Stripe from 'stripe';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create-setup-intent')
  async createSetupIntent(@Body() body: { customerId?: string }) {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2025-10-29.clover',
    });
    const { customerId } = body;

    const params: Stripe.SetupIntentCreateParams = {
      payment_method_types: ['card'],
    };
    if (customerId) params.customer = customerId;

    const si = await stripe.setupIntents.create(params);
    return { clientSecret: si.client_secret, setupIntentId: si.id };
  }

  /**
   * Create a PaymentIntent for Stripe after creating a WooCommerce order
   */
  @Post('create-intent')
  async createPaymentIntent(
    @Body()
    body: {
      amount: number;
      currency: string;
      customer_name: string;
      customer_email: string;
      items: { product_id: number; quantity: number }[];
    },
  ) {
    try {
      // 🔍 Log the body so you can see what frontend sent
      console.log('Received body:', body);

      const { amount, currency, customer_name, customer_email, items } = body;

      if (!amount || !currency || !customer_name || !customer_email) {
        throw new HttpException(
          'Missing required fields',
          HttpStatus.BAD_REQUEST,
        );
      }

      // 1️⃣ Create WooCommerce order first
      const orderId = await this.paymentsService.createWooOrder(
        customer_name,
        customer_email,
        items,
      );

      // 2️⃣ Create Stripe PaymentIntent with metadata
      const clientSecret = await this.paymentsService.createStripePaymentIntent(
        amount,
        currency,
        {
          order_id: orderId.toString(),
          customer_name,
          customer_email,
        },
      );

      return { clientSecret, orderId };
    } catch (error: unknown) {
      console.error('Error in createPaymentIntent:', error);

      // 1️⃣ If it's a known HttpException, re-throw it
      if (error instanceof HttpException) {
        throw error;
      }

      // 2️⃣ If it's a normal Error object, safely access .message
      if (error instanceof Error) {
        throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
      }

      // 3️⃣ Fallback for unknown error types
      throw new HttpException(
        'Failed to create payment intent',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Create order notes and update to payment complete after paying for a WooCommerce order
   */
  @Post('complete-order')
  async completeOrder(
    @Body() body: { orderId: number; paymentIntentId: string; notes?: string },
  ): Promise<{ id: number; status: string; [key: string]: any }> {
    const { orderId, paymentIntentId, notes } = body;
    return this.paymentsService.completeWooOrder(
      orderId,
      paymentIntentId,
      notes,
    );
  }
}
