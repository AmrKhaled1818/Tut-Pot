import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getRoot() {
    return {
      message: 'TutPot API is running',
      version: '1.0.0',
      endpoints: {
        auth: '/auth',
        courses: '/courses',
        sheets: '/sheets',
        sessions: '/sessions',
        questions: '/questions',
        submissions: '/submissions',
        analytics: '/analytics',
      },
      health: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}

