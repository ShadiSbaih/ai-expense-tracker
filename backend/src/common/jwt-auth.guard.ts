import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedRequest } from './current-user.decorator.js';

interface JwtPayload {
  userId: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Not authorized, no token');
    }

    try {
      const token = authorization.slice('Bearer '.length);
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      if (!Number.isInteger(payload.userId)) throw new Error('Invalid user id');
      request.userId = payload.userId;
      return true;
    } catch {
      throw new UnauthorizedException('Not authorized, token failed');
    }
  }
}
