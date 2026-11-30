import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('analytics')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('seller')
  getSellerDashboard(@CurrentUser() user: AuthUser) {
    return this.analyticsService.getSellerDashboard(user);
  }

  @Get('supervisor')
  @RequirePermissions('notes.read', 'payments.read')
  getSupervisorDashboard() {
    return this.analyticsService.getSupervisorDashboard();
  }

  @Get('owner')
  @RequirePermissions('intelligence.read')
  getOwnerDashboard(@Query('months') months?: string, @Query('date') date?: string) {
    const m = months ? parseInt(months, 10) : 6;
    return this.analyticsService.getOwnerDashboard([3, 6, 12].includes(m) ? m : 6, date);
  }

  @Get('intelligence')
  @RequirePermissions('intelligence.read')
  getIntelligence(@Query('months') months?: string) {
    const m = months ? parseInt(months, 10) : 6;
    return this.analyticsService.getJoyaIntelligence([3, 6, 12].includes(m) ? m : 6);
  }
}
