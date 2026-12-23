import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { LeaderboardsService } from './leaderboards.service'

@Controller('leaderboards')
@UseGuards(SupabaseAuthGuard)
export class LeaderboardsController {
  constructor(@Inject(LeaderboardsService) private readonly leaderboards: LeaderboardsService) {}

  @Get()
  get(@CurrentUser() user: AuthUser, @Query() query: Record<string, unknown>) {
    return this.leaderboards.get(user, query)
  }
}
