import { Controller, Get, Inject, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { DailyService } from './daily.service'

@Controller('daily')
@UseGuards(SupabaseAuthGuard)
export class DailyController {
  constructor(@Inject(DailyService) private readonly daily: DailyService) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.daily.get(user)
  }
}
