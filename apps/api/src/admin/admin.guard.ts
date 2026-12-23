import {
  Inject,
  Injectable,
  ForbiddenException,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import type { Request } from 'express'
import { SupabaseService } from '../supabase/supabase.service'
import type { AuthUser } from '../auth/auth.types'

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>()
    const user = request.user
    if (!user) throw new UnauthorizedException('Missing user')
    const { data, error } = await this.supabase.admin
      .from('profiles')
      .select('is_admin, role')
      .eq('id', user.id)
      .maybeSingle()
    if (error) throw new ForbiddenException('Could not verify admin access')
    const row = data as { is_admin?: boolean; role?: string } | null
    if (!row?.is_admin && row?.role !== 'admin') throw new ForbiddenException('Admin access required')
    return true
  }
}
