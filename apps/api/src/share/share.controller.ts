import { Body, Controller, Get, Inject, Post, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { ShareService } from './share.service'

@Controller('share')
@UseGuards(SupabaseAuthGuard)
export class ShareController {
  constructor(@Inject(ShareService) private readonly share: ShareService) {}

  @Post('events')
  record(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.share.record(user, body)
  }

  @Get('summary')
  summary(@CurrentUser() user: AuthUser) {
    return this.share.summary(user)
  }
}
