import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-09-30.clover',
  });

  /**
   * Create a PaymentIntent
   * param amount in cents
   * param currency e.g., 'usd'
   */
  async createPaymentIntent(amount: number, currency: string) {
    const paymentIntent = await this.stripe.paymentIntents.create({
      amount,
      currency,
      automatic_payment_methods: { enabled: true },
    });

    return paymentIntent.client_secret;
  }

  /**
   * Handle Stripe webhook events
   * param payload raw request body from Stripe
   * param signature stripe-signature header
   */
  handleWebhook(payload: Buffer, signature: string) {
    const event = this.stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );

    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object;
        console.log('Payment succeeded:', paymentIntent.id);
        // Optional: create order in WooCommerce or DB
        break;
      }
      case 'payment_intent.payment_failed': {
        const failedIntent = event.data.object;
        console.log('Payment failed:', failedIntent.id);
        break;
      }
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return { received: true };
  }
}
