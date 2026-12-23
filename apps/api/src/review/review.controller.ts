import { Controller, Get, Inject, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { ReviewService } from './review.service'

@Controller('review')
@UseGuards(SupabaseAuthGuard)
export class ReviewController {
  constructor(@Inject(ReviewService) private readonly review: ReviewService) {}

  @Get()
  getQueue(@CurrentUser() user: AuthUser) {
    return this.review.getQueue(user)
  }
}
