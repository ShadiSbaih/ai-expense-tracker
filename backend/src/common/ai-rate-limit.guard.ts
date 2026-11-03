import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { AuthenticatedRequest } from './current-user.decorator.js';

@Injectable()
export class AiRateLimitGuard implements CanActivate {
  private static readonly windows = new Map<number, { startedAt: number; count: number }>();
  private static lastCleanupAt = 0;
  private readonly limit = 5;
  private readonly windowMs = 60_000;

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const now = Date.now();
    if (now - AiRateLimitGuard.lastCleanupAt >= this.windowMs) {
      for (const [userId, window] of AiRateLimitGuard.windows) {
        if (now - window.startedAt >= this.windowMs) AiRateLimitGuard.windows.delete(userId);
      }
      AiRateLimitGuard.lastCleanupAt = now;
    }
    const current = AiRateLimitGuard.windows.get(request.userId);
    if (!current || now - current.startedAt >= this.windowMs) {
      AiRateLimitGuard.windows.set(request.userId, { startedAt: now, count: 1 });
      return true;
    }
    if (current.count >= this.limit) throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS);
    current.count += 1;
    return true;
  }
}
