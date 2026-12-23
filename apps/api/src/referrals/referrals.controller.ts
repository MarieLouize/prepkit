import { Body, Controller, Get, Inject, Post, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { ReferralsService } from './referrals.service'

@Controller('referrals')
@UseGuards(SupabaseAuthGuard)
export class ReferralsController {
  constructor(@Inject(ReferralsService) private readonly referrals: ReferralsService) {}

  @Get()
  summary(@CurrentUser() user: AuthUser) {
    return this.referrals.summary(user)
  }

  @Post('apply')
  apply(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.referrals.apply(user, body)
  }
}
