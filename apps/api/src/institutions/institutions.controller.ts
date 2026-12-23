import { Body, Controller, Delete, Get, Inject, Param, Post, Query, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { InstitutionsService } from './institutions.service'

@Controller('institutions')
@UseGuards(SupabaseAuthGuard)
export class InstitutionsController {
  constructor(@Inject(InstitutionsService) private readonly institutions: InstitutionsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.institutions.list(user)
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.institutions.create(user, body)
  }

  @Post('join')
  join(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.institutions.join(user, body)
  }

  @Post(':id/invites')
  createInvite(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    return this.institutions.createInvite(user, id, body)
  }

  @Get(':id/members')
  members(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.institutions.members(user, id)
  }

  @Get(':id/overview')
  overview(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.institutions.overview(user, id)
  }

  @Get(':id/leaderboard')
  leaderboard(@CurrentUser() user: AuthUser, @Param('id') id: string, @Query() query: Record<string, unknown>) {
    return this.institutions.leaderboard(user, id, query)
  }

  @Delete(':id/leave')
  leave(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.institutions.leave(user, id)
  }
}
