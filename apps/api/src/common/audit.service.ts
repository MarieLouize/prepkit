import { Inject, Injectable } from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'

@Injectable()
export class AuditService {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  async log(actorId: string | null, action: string, entityType?: string, entityId?: string, details: Record<string, unknown> = {}) {
    try {
      await this.supabase.admin.from('audit_logs').insert({
        actor_id: actorId,
        action,
        entity_type: entityType ?? null,
        entity_id: entityId ?? null,
        details,
      })
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', type: 'audit_log_failed', action, message: String(error) }))
    }
  }
}
