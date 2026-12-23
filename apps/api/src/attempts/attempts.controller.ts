import { Body, Controller, Inject, Post, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { AttemptsService } from './attempts.service'

@Controller('attempts')
@UseGuards(SupabaseAuthGuard)
export class AttemptsController {
  constructor(@Inject(AttemptsService) private readonly attempts: AttemptsService) {}

  @Post('sync')
  sync(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.attempts.sync(user, body)
  }
}
