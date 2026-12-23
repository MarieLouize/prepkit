import { Body, Controller, Inject, Post, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { AnalyticsService } from './analytics.service'

@Controller('analytics')
@UseGuards(SupabaseAuthGuard)
export class AnalyticsController {
  constructor(@Inject(AnalyticsService) private readonly analytics: AnalyticsService) {}

  @Post('events')
  ingest(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.analytics.ingest(user, body)
  }
}
