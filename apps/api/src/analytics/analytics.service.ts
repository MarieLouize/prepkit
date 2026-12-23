import { BadRequestException, Inject, Injectable, InternalServerErrorException } from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import type { AuthUser } from '../auth/auth.types'
import { isRecord, optionalString, normalizeTimestamp, requireString } from '../common/validation'

@Injectable()
export class AnalyticsService {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  async ingest(user: AuthUser, body: unknown) {
    const rawEvents = isRecord(body) && Array.isArray(body.events) ? body.events : isRecord(body) ? [body] : null
    if (!rawEvents) throw new BadRequestException('events must be an array')
    if (rawEvents.length > 100) throw new BadRequestException('Too many events (max 100)')
    const rows = rawEvents.map((raw, index) => {
      if (!isRecord(raw)) throw new BadRequestException(`events[${index}] must be an object`)
      const name = requireString(raw.name, `events[${index}].name`, 1, 80)
      const properties = raw.properties === undefined ? {} : raw.properties
      if (!isRecord(properties)) throw new BadRequestException(`events[${index}].properties must be an object`)
      const occurredAt = raw.occurredAt === undefined ? new Date().toISOString() : normalizeTimestamp(raw.occurredAt, `events[${index}].occurredAt`)
      return { user_id: user.id, name, properties, occurred_at: occurredAt }
    })
    const { error } = await this.supabase.admin.from('analytics_events').insert(rows)
    if (error) throw new InternalServerErrorException(error.message)
    return { accepted: rows.length }
  }

  async trackServerEvent(userId: string | null, name: string, properties: Record<string, unknown> = {}) {
    try {
      await this.supabase.admin.from('analytics_events').insert({ user_id: userId, name, properties })
    } catch {
      // analytics must not break core requests
    }
  }
}
