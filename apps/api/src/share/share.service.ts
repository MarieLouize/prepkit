import { BadRequestException, Inject, Injectable, InternalServerErrorException } from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import type { AuthUser } from '../auth/auth.types'
import { isRecord, optionalString, requireString } from '../common/validation'

@Injectable()
export class ShareService {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  async record(user: AuthUser, body: unknown) {
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const artifactType = requireString(body.artifactType, 'artifactType', 1, 60)
    const channel = optionalString(body.channel, 'channel', 40) || 'unknown'
    const refCode = optionalString(body.refCode, 'refCode', 60) ?? null
    const campaign = optionalString(body.campaign, 'campaign', 60) ?? null
    const metadata = body.metadata === undefined ? {} : body.metadata
    if (!isRecord(metadata)) throw new BadRequestException('metadata must be an object')
    const { data, error } = await this.supabase.admin
      .from('share_events')
      .insert({ user_id: user.id, artifact_type: artifactType, channel, ref_code: refCode, campaign, metadata })
      .select('id, created_at')
      .single()
    if (error) throw new InternalServerErrorException(error.message)
    return { id: data.id, createdAt: data.created_at }
  }

  async summary(user: AuthUser) {
    const { data, error } = await this.supabase.admin
      .from('share_events')
      .select('artifact_type, channel, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) throw new InternalServerErrorException(error.message)
    const byArtifact: Record<string, number> = {}
    const byChannel: Record<string, number> = {}
    for (const row of (data ?? []) as Array<{ artifact_type: string; channel: string }>) {
      byArtifact[row.artifact_type] = (byArtifact[row.artifact_type] ?? 0) + 1
      byChannel[row.channel] = (byChannel[row.channel] ?? 0) + 1
    }
    return { total: (data ?? []).length, byArtifact, byChannel }
  }
}
