import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import type { Request } from 'express'
import { SupabaseService } from '../supabase/supabase.service'
import type { AuthUser } from './auth.types'

interface RequestWithUser extends Request {
  user?: AuthUser
}

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>()
    const header = request.headers.authorization
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token')
    }
    const token = header.slice('Bearer '.length).trim()
    if (!token) throw new UnauthorizedException('Missing bearer token')
    const { data, error } = await this.supabase.admin.auth.getUser(token)
    if (error || !data.user) {
      throw new UnauthorizedException('Invalid or expired session')
    }
    request.user = {
      id: data.user.id,
      email: data.user.email ?? undefined,
      userMetadata: data.user.user_metadata as Record<string, unknown> | undefined,
    }
    return true
  }
}
