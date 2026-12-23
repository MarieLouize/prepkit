import { Body, Controller, Delete, Get, Inject, Patch, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { ContentService } from '../content/content.service'
import { MeService } from './me.service'

@Controller('me')
@UseGuards(SupabaseAuthGuard)
export class MeController {
  constructor(
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(MeService) private readonly me: MeService,
  ) {}

  @Get()
  async getMe(@CurrentUser() user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    return this.me.getMe(profile)
  }

  @Patch()
  async updateMe(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.me.updateMe(user, body)
  }

  @Get('export')
  exportData(@CurrentUser() user: AuthUser) {
    return this.me.exportData(user)
  }

  @Delete()
  deleteAccount(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.me.deleteAccount(user, body)
  }
}
