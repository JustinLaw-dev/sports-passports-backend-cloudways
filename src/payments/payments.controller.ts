import {
  Controller,
  Post,
  Body,
  Req,
  Res,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express'; // ✅ type-only import
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  /**
   * Create a PaymentIntent for Stripe
   */
  @Post('create-intent')
  async createPaymentIntent(
    @Body() body: { amount: number; currency: string },
  ) {
    if (!body.amount || !body.currency) {
      throw new HttpException(
        'Missing amount or currency',
        HttpStatus.BAD_REQUEST,
      );
    }

    const clientSecret = await this.paymentsService.createPaymentIntent(
      body.amount,
      body.currency,
    );

    return { clientSecret };
  }

  /**
   * Stripe Webhook Handler
   */
  @Post('webhook')
  handleWebhook(@Req() req: Request, @Res() res: Response) {
    try {
      const signatureHeader = req.headers['stripe-signature'];

      if (!signatureHeader) {
        throw new HttpException(
          'Missing Stripe signature',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Handle string | string[] safely
      const signature: string = Array.isArray(signatureHeader)
        ? signatureHeader[0]
        : signatureHeader;

      const result = this.paymentsService.handleWebhook(req.body, signature);

      // Respond 200 to Stripe
      return res.status(200).json(result);
    } catch (err) {
      console.error('Webhook error:', err);
      return res.status(400).json({ error: 'Webhook handling failed' });
    }
  }
}
