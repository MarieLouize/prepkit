import { Body, Controller, Inject, Post, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { GemsService } from './gems.service'

@Controller('gems')
@UseGuards(SupabaseAuthGuard)
export class GemsController {
  constructor(@Inject(GemsService) private readonly gems: GemsService) {}

  @Post('spend')
  spend(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.gems.spend(user, body)
  }
}
