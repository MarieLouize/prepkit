import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Post,
  Req,
  UseGuards,
  type RawBodyRequest,
} from '@nestjs/common'
import type { Request } from 'express'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { PaymentsService } from './payments.service'

@Controller('subscription')
@UseGuards(SupabaseAuthGuard)
export class SubscriptionController {
  constructor(@Inject(PaymentsService) private readonly payments: PaymentsService) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.payments.getSubscription(user)
  }

  @Post('checkout')
  checkout(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.payments.checkout(user, body)
  }

  @Post('verify')
  verify(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.payments.verify(user, body)
  }

  @Post('cancel')
  cancel(@CurrentUser() user: AuthUser) {
    return this.payments.cancel(user)
  }
}

@Controller('payments/paystack')
export class PaymentsWebhookController {
  constructor(@Inject(PaymentsService) private readonly payments: PaymentsService) {}

  @Post('webhook')
  @HttpCode(200)
  webhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-paystack-signature') signature?: string,
  ) {
    if (!request.rawBody) throw new BadRequestException('Missing raw request body')
    return this.payments.handleWebhook(request.rawBody, signature)
  }
}
