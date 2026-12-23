import { Controller, Get, Inject, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { ContentService } from '../content/content.service'
import { ProgressService } from './progress.service'

@Controller('progress')
@UseGuards(SupabaseAuthGuard)
export class ProgressController {
  constructor(
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(ProgressService) private readonly progress: ProgressService,
  ) {}

  @Get()
  async getProgress(@CurrentUser() user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    return this.progress.getProgress(profile)
  }
}
