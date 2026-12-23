import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { SquadsService } from './squads.service'

@Controller('squads')
@UseGuards(SupabaseAuthGuard)
export class SquadsController {
  constructor(@Inject(SquadsService) private readonly squads: SquadsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.squads.list(user)
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.squads.create(user, body)
  }

  @Post('join')
  join(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.squads.join(user, body)
  }

  @Get('discover')
  discover(@CurrentUser() user: AuthUser) {
    return this.squads.discover(user)
  }

  @Get('leaderboard')
  leaderboard() {
    return this.squads.leaderboard()
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.squads.get(user, id)
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    return this.squads.update(user, id, body)
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.squads.remove(user, id)
  }

  @Post(':id/leave')
  leave(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.squads.leave(user, id)
  }

  @Post(':id/regenerate-invite')
  regenerateInvite(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.squads.regenerateInvite(user, id)
  }

  @Post(':id/transfer-host')
  transferHost(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    return this.squads.transferHost(user, id, body)
  }
}
