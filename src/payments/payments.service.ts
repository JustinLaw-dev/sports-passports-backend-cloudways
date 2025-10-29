import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios, { AxiosResponse } from 'axios';
import Stripe from 'stripe';

interface WooOrderItem {
  product_id: number;
  quantity: number;
}

interface WooOrderResponse {
  id: number;
  status: string;
  [key: string]: any; // allow other optional WooCommerce fields
}

@Injectable()
export class PaymentsService {
  private stripe: Stripe;
  private wooBaseUrl: string;
  private wooConsumerKey: string;
  private wooConsumerSecret: string;

  constructor() {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2025-09-30.clover',
    });

    this.wooBaseUrl = process.env.WC_API_URL!;
    this.wooConsumerKey = process.env.WC_CONSUMER_KEY!;
    this.wooConsumerSecret = process.env.WC_CONSUMER_SECRET!;
  }

  /**
   * Create a WooCommerce order
   */
  async createWooOrder(
    customer_name: string,
    customer_email: string,
    items: WooOrderItem[],
  ): Promise<number> {
    try {
      const orderData = {
        payment_method: 'stripe',
        payment_method_title: 'Stripe',
        set_paid: false,
        billing: {
          first_name: customer_name,
          email: customer_email,
        },
        line_items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
      };

      const response: AxiosResponse<WooOrderResponse> = await axios.post(
        `${this.wooBaseUrl}/orders`,
        orderData,
        {
          auth: {
            username: this.wooConsumerKey,
            password: this.wooConsumerSecret,
          },
        },
      );

      return response.data.id;
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        console.error(
          'WooCommerce order creation error:',
          error.response?.data || error.message,
        );
      } else if (error instanceof Error) {
        console.error('WooCommerce order creation error:', error.message);
      } else {
        console.error('WooCommerce order creation error:', error);
      }

      throw new HttpException(
        'Failed to create WooCommerce order',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Create a Stripe PaymentIntent
   */
  async createStripePaymentIntent(
    amount: number,
    currency: string,
    metadata: Record<string, string>,
  ): Promise<string> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount,
        currency,
        metadata,
      });

      return paymentIntent.client_secret!;
    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error('Stripe PaymentIntent error:', error.message);
      } else {
        console.error('Stripe PaymentIntent error:', error);
      }

      throw new HttpException(
        'Failed to create Stripe PaymentIntent',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Set Order to "completed" and add notes regarding payment intent
   */
  async completeWooOrder(
    orderId: number,
    paymentIntentId: string,
    notes?: string,
  ): Promise<{ id: number; status: string; [key: string]: any }> {
    if (!orderId || !paymentIntentId) {
      throw new HttpException(
        'Missing orderId or paymentIntentId',
        HttpStatus.BAD_REQUEST,
      );
    }

    try {
      // 1️⃣ Add a note to the order
      await axios.post(
        `${this.wooBaseUrl}/orders/${orderId}/notes`,
        {
          note:
            notes ||
            `Payment confirmed via Stripe (PaymentIntent ID: ${paymentIntentId})`,
          customer_note: false,
        },
        {
          auth: {
            username: this.wooConsumerKey,
            password: this.wooConsumerSecret,
          },
        },
      );

      // 2️⃣ Update the order status to "completed"
      const updatedOrder: AxiosResponse<WooOrderResponse> = await axios.put(
        `${this.wooBaseUrl}/orders/${orderId}`,
        {
          status: 'completed',
        },
        {
          auth: {
            username: this.wooConsumerKey,
            password: this.wooConsumerSecret,
          },
        },
      );

      return updatedOrder.data;
    } catch (error: unknown) {
      console.error('Failed to complete WooCommerce order:', error);

      let message = 'Failed to complete WooCommerce order';
      if (axios.isAxiosError(error)) {
        console.error('Axios Error');
        // message = error.response?.data?.message || error.message;
      } else if (error instanceof Error) {
        message = error.message;
      }

      throw new HttpException(message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
