import { Body, Controller, Get, Inject, Param, Patch, Post, Query, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { AdminGuard } from './admin.guard'
import { AdminService } from './admin.service'

@Controller('admin')
@UseGuards(SupabaseAuthGuard, AdminGuard)
export class AdminController {
  constructor(@Inject(AdminService) private readonly admin: AdminService) {}

  @Get('reports')
  reports(@Query('status') status?: string) {
    return this.admin.listReports(status)
  }

  @Patch('reports/:id')
  updateReport(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    return this.admin.updateReport(user, id, body)
  }

  @Patch('questions/:id')
  updateQuestion(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    return this.admin.updateQuestion(user, id, body)
  }

  @Get('audit-logs')
  auditLogs(@Query('limit') limit?: string) {
    return this.admin.listAuditLogs(limit ? Number(limit) : 100)
  }

  @Get('metrics')
  metrics() {
    return this.admin.metrics()
  }

  @Get('fraud-flags')
  fraudFlags() {
    return this.admin.listFraudFlags()
  }

  @Post('fraud-flags/:id/resolve')
  resolveFlag(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.admin.resolveFraudFlag(user, id)
  }
}
