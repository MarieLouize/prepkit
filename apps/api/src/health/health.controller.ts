import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'

@Controller('health')
export class HealthController {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  @Get()
  health() {
    return {
      ok: true,
      service: 'prepkit-api',
      version: process.env.npm_package_version ?? '0.0.0',
      timestamp: new Date().toISOString(),
    }
  }

  @Get('ready')
  async ready() {
    const started = Date.now()
    const { count, error } = await this.supabase.admin
      .from('jamb_topics')
      .select('id', { count: 'exact', head: true })
    if (error) {
      throw new ServiceUnavailableException({
        ok: false,
        code: 'SUPABASE_UNAVAILABLE',
        message: 'Supabase is not reachable',
        service: 'prepkit-api',
        timestamp: new Date().toISOString(),
      })
    }
    if (!count) {
      throw new ServiceUnavailableException({
        ok: false,
        code: 'CONTENT_NOT_SEEDED',
        message: 'Content tables are empty; run the seed script',
        service: 'prepkit-api',
        timestamp: new Date().toISOString(),
      })
    }
    return {
      ok: true,
      service: 'prepkit-api',
      database: 'up',
      topics: count,
      latencyMs: Date.now() - started,
      timestamp: new Date().toISOString(),
    }
  }
}
