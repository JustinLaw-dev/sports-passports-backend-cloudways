// src/woo/woo.service.ts
import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class PaymentsService {
  private readonly apiUrl = process.env.WC_API_URL;
  private readonly auth = {
    username: process.env.WC_CONSUMER_KEY!,
    password: process.env.WC_CONSUMER_SECRET!,
  };

  // -----------------------------
  // Create WooCommerce order
  // -----------------------------
  async createNewOrder(
    cart: any[],
    customer: any,
    metadata: Record<string, any> = {},
  ) {
    // Transform cart items for WooCommerce API
    const line_items = cart.map((item) => ({
      product_id: item.id,
      quantity: item.quantity,
    }));

    // Map metadata for WooCommerce
    const meta_data = Object.entries(metadata).map(([key, value]) => ({
      key,
      value,
    }));

    const orderData = {
      status: 'pending',
      set_paid: false,
      customer_id: customer.wp_id,
      billing: {
        first_name: customer.firstName,
        last_name: customer.lastName,
        email: customer.email,
        address_1: customer.address || '',
        city: customer.city || '',
        state: customer.state || '',
        postcode: customer.zip || '',
      },
      line_items,
      meta_data,
    };

    const { data } = await axios.post(`${this.apiUrl}/orders`, orderData, {
      auth: this.auth,
    });
    // Build pay link for WooCommerce-hosted checkout page
    const pay_link = `${process.env.WC_STORE_URL}/checkout/order-pay/${data.id}/?pay_for_order=true&key=${data.order_key}`;

    // Return order ID, order key, and pay link
    return {
      order_id: data.id,
      order_key: data.order_key,
      pay_link,
    };
  }

  // Fetch Woo order by ID
  async getOrder(orderId: number) {
    const { data } = await axios.get(`${this.apiUrl}/orders/${orderId}`, {
      auth: this.auth,
    });
    return data;
  }

  // Update Woo order (e.g., mark paid, add metadata)
  async updateOrder(orderId: number, updates: any) {
    const { data } = await axios.put(
      `${this.apiUrl}/orders/${orderId}`,
      updates,
      { auth: this.auth },
    );
    return data;
  }

  // -----------------------------
  // Create subscription order
  // -----------------------------
  async createSubscriptionOrder(
    customerId: number,
    parentOrder: any,
    lineItems: any[],
    billing: any,
    metadata: Record<string, any> = {},
    parentId?: number,
  ) {
    // Get the first product_id (assuming one subscription product per order)
    const productId = lineItems[0]?.product_id;
    let billing_period = 'month';
    let billing_interval = '1';

    // retrieve product subscription details (period, interval)
    if (productId) {
      try {
        const { data: product } = await axios.get(
          `${this.apiUrl}/products/${productId}`,
          { auth: this.auth },
        );

        // Woo stores subscription meta on product
        const periodMeta =
          product.meta_data?.find((m: any) => m.key === '_subscription_period')
            ?.value || 'month';
        const intervalMeta =
          product.meta_data?.find(
            (m: any) => m.key === '_subscription_period_interval',
          )?.value || '1';

        billing_period = periodMeta;
        billing_interval = intervalMeta;

        console.log(
          `Subscription product ${productId} billing: every ${billing_interval} ${billing_period}(s)`,
        );
      } catch (err: any) {
        console.warn(
          'Failed to fetch product meta for subscription:',
          err.message,
        );
      }
    }

    // Build subscription line items
    const line_items = lineItems.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
      subtotal: item.subtotal || item.total || undefined,
      total: item.total || undefined,
    }));

    const meta_data = Object.entries(metadata).map(([key, value]) => ({
      key,
      value,
    }));

    const subscriptionData = {
      parent_id: parentId || undefined,
      customer_id: customerId || undefined, // optional if logged in
      billing_period,
      billing_interval,
      billing,
      line_items,
      meta_data,
      status: 'active', // subscription status set to active bc this is step following payment and initial order completion
      payment_method: parentOrder.payment_method || 'stripe',
      payment_method_title: parentOrder.payment_method_title || 'Stripe',
    };

    console.log('Creating Woo Subscription:', subscriptionData);

    // POST to Subscriptions API
    const { data } = await axios.post(
      `${this.apiUrl}/subscriptions`,
      subscriptionData,
      { auth: this.auth },
    );

    console.log('Woo Subscription created:', data);

    // Build pay link for initial order
    // const pay_link = `${process.env.WC_STORE_URL}/checkout/order-pay/${initialOrder.id}/?pay_for_order=true&key=${initialOrder.order_key}`;

    // Use payment_url directly
    if (!data.payment_url) {
      throw new Error(
        'Subscription created but no payment URL returned. Check product type and payment method.',
      );
    }

    return {
      subscription_id: data.id,
      pay_link: data.payment_url,
      total: data.total,
    };
  }
}
