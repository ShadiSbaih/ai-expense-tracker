import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root(): { message: string } {
    return { message: 'AI Expense Tracker API is running' };
  }
}

@Controller('health')
export class HealthController {
  @Get()
  health(): { status: string; uptime: number; timestamp: string } {
    return {
      status: 'OK',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}
