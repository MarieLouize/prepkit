import { Inject, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import type { AuthUser } from '../auth/auth.types'

@Injectable()
export class NotificationsService {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  private client() {
    return this.supabase.admin
  }

  async create(userId: string, kind: string, title: string, body = '', data: Record<string, unknown> = {}) {
    const { error } = await this.client()
      .from('notifications')
      .insert({ user_id: userId, kind, title, body, data })
    if (error) {
      console.error(JSON.stringify({ level: 'error', type: 'notification_insert_failed', userId, kind, message: error.message }))
    }
  }

  async list(user: AuthUser, unreadOnly = false) {
    let query = this.client()
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
    if (unreadOnly) query = query.is('read_at', null)
    const [itemsResult, unreadResult] = await Promise.all([
      query,
      this.client()
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .is('read_at', null),
    ])
    if (itemsResult.error) throw new InternalServerErrorException(itemsResult.error.message)
    if (unreadResult.error) throw new InternalServerErrorException(unreadResult.error.message)
    return {
      unreadCount: unreadResult.count ?? 0,
      items: ((itemsResult.data ?? []) as Array<Record<string, unknown>>).map((row) => ({
        id: row.id,
        kind: row.kind,
        title: row.title,
        body: row.body,
        data: row.data,
        readAt: row.read_at,
        createdAt: row.created_at,
      })),
    }
  }

  async markRead(user: AuthUser, id: string) {
    const { data, error } = await this.client()
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new NotFoundException('Notification not found')
    return { id, readAt: (data as Record<string, unknown>).read_at }
  }

  async markAllRead(user: AuthUser) {
    const { error } = await this.client()
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .is('read_at', null)
    if (error) throw new InternalServerErrorException(error.message)
    return { ok: true }
  }
}
