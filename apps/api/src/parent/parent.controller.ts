import { Body, Controller, Delete, Get, Inject, Param, Post, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { ParentService } from './parent.service'

@Controller('parent')
@UseGuards(SupabaseAuthGuard)
export class ParentController {
  constructor(@Inject(ParentService) private readonly parent: ParentService) {}

  @Get('status')
  status(@CurrentUser() user: AuthUser) {
    return this.parent.studentStatus(user)
  }

  @Post('invites')
  createInvite(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.parent.createInvite(user, body)
  }

  @Post('invites/:id/revoke')
  revokeInvite(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.parent.revokeInvite(user, id)
  }

  @Post('links/redeem')
  redeem(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.parent.redeem(user, body)
  }

  @Get('children')
  children(@CurrentUser() user: AuthUser) {
    return this.parent.children(user)
  }

  @Get('children/:studentId')
  childDetail(@CurrentUser() user: AuthUser, @Param('studentId') studentId: string) {
    return this.parent.childDetail(user, studentId)
  }

  @Delete('links/:linkId')
  revokeLink(@CurrentUser() user: AuthUser, @Param('linkId') linkId: string) {
    return this.parent.revokeLink(user, linkId)
  }
}
