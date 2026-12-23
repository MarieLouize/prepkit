import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common'
import { allowedGemSpend } from '@prepkit/shared'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import type { AuthUser } from '../auth/auth.types'
import { isRecord, optionalString } from '../common/validation'

@Injectable()
export class GemsService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
  ) {}

  async spend(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const reason = optionalString(body.reason, 'reason', 40)
    if (!reason) throw new BadRequestException('reason is required')
    const expectedAmount = allowedGemSpend(reason)
    if (expectedAmount === null) throw new BadRequestException('Unsupported gem reason')
    if (body.amount !== undefined) {
      const amount = Number(body.amount)
      if (!Number.isInteger(amount) || amount !== expectedAmount) {
        throw new BadRequestException(`amount for ${reason} must be ${expectedAmount}`)
      }
    }
    const refId = optionalString(body.refId, 'refId', 200) ?? null
    const { data, error } = await this.supabase.admin.rpc('spend_gems', {
      p_user_id: profile.id,
      p_amount: expectedAmount,
      p_reason: reason,
      p_ref_id: refId,
    })
    if (error) {
      if ((error.message ?? '').includes('INSUFFICIENT_GEMS')) {
        throw new HttpException(
          { statusCode: HttpStatus.PAYMENT_REQUIRED, code: 'INSUFFICIENT_GEMS', message: 'Not enough gems' },
          HttpStatus.PAYMENT_REQUIRED,
        )
      }
      if ((error.message ?? '').includes('INVALID_')) throw new BadRequestException(error.message)
      throw new InternalServerErrorException(error.message)
    }
    const payload = isRecord(data) ? data : {}
    return {
      reason,
      amount: expectedAmount,
      spent: payload.spent ?? false,
      idempotent: payload.idempotent ?? false,
      gems: payload.gems ?? 0,
      freezes: payload.freezes ?? 0,
    }
  }
}
