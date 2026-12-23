import { Body, Controller, Get, Inject, Param, Post, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { ChallengesService } from './challenges.service'

@Controller('challenges')
@UseGuards(SupabaseAuthGuard)
export class ChallengesController {
  constructor(@Inject(ChallengesService) private readonly challenges: ChallengesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.challenges.list(user)
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.challenges.get(user, id)
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.challenges.create(user, body)
  }

  @Post(':id/accept')
  accept(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.challenges.accept(user, id)
  }

  @Post(':id/submit')
  submit(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    return this.challenges.submit(user, id, body)
  }

  @Post(':id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.challenges.cancel(user, id)
  }
}
