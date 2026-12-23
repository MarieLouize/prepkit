import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { SupabaseService } from './supabase/supabase.service'
import { SupabaseAuthGuard } from './auth/auth.guard'
import { ContentService } from './content/content.service'
import { ContentController } from './content/content.controller'
import { PublicProfileController } from './content/public-profile.controller'
import { ProgressService } from './progress/progress.service'
import { MeService } from './me/me.service'
import { MeController } from './me/me.controller'
import { AttemptsService } from './attempts/attempts.service'
import { AttemptsController } from './attempts/attempts.controller'
import { SessionsService } from './sessions/sessions.service'
import { SessionsController } from './sessions/sessions.controller'
import { DailyService } from './daily/daily.service'
import { DailyController } from './daily/daily.controller'
import { ReviewService } from './review/review.service'
import { ReviewController } from './review/review.controller'
import { GemsService } from './gems/gems.service'
import { GemsController } from './gems/gems.controller'
import { ProgressController } from './progress/progress.controller'
import { HealthController } from './health/health.controller'
import { DocsController } from './docs/docs.controller'
import { NotificationsService } from './notifications/notifications.service'
import { NotificationsController } from './notifications/notifications.controller'
import { AuditService } from './common/audit.service'
import { AchievementsService } from './achievements/achievements.service'
import { AchievementsController } from './achievements/achievements.controller'
import { AnalyticsService } from './analytics/analytics.service'
import { AnalyticsController } from './analytics/analytics.controller'
import { SquadsService } from './squads/squads.service'
import { SquadsController } from './squads/squads.controller'
import { LeaderboardsService } from './leaderboards/leaderboards.service'
import { LeaderboardsController } from './leaderboards/leaderboards.controller'
import { ReferralsService } from './referrals/referrals.service'
import { ReferralsController } from './referrals/referrals.controller'
import { ChallengesService } from './challenges/challenges.service'
import { ChallengesController } from './challenges/challenges.controller'
import { ShareService } from './share/share.service'
import { ShareController } from './share/share.controller'
import { PaymentsService } from './payments/payments.service'
import { PaymentsWebhookController, SubscriptionController } from './payments/payments.controller'
import { ParentService } from './parent/parent.service'
import { ParentController } from './parent/parent.controller'
import { InstitutionsService } from './institutions/institutions.service'
import { InstitutionsController } from './institutions/institutions.controller'
import { AdminGuard } from './admin/admin.guard'
import { AdminService } from './admin/admin.service'
import { AdminController } from './admin/admin.controller'

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
      skipIf: (context) => {
        const request = context.switchToHttp().getRequest<{ path?: string }>()
        return request.path === '/v1/health'
      },
    }),
  ],
  controllers: [
    HealthController,
    MeController,
    AttemptsController,
    SessionsController,
    DailyController,
    ReviewController,
    GemsController,
    ProgressController,
    ContentController,
    PublicProfileController,
    NotificationsController,
    AchievementsController,
    AnalyticsController,
    SquadsController,
    LeaderboardsController,
    ReferralsController,
    ChallengesController,
    ShareController,
    SubscriptionController,
    PaymentsWebhookController,
    ParentController,
    InstitutionsController,
    AdminController,
    DocsController,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    SupabaseService,
    SupabaseAuthGuard,
    AdminGuard,
    ContentService,
    ProgressService,
    MeService,
    AttemptsService,
    SessionsService,
    DailyService,
    ReviewService,
    GemsService,
    NotificationsService,
    AuditService,
    AchievementsService,
    AnalyticsService,
    SquadsService,
    LeaderboardsService,
    ReferralsService,
    ChallengesService,
    ShareService,
    PaymentsService,
    ParentService,
    InstitutionsService,
    AdminService,
  ],
})
export class AppModule {}
