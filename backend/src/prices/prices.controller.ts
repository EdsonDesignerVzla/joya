import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { PricesService } from './prices.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('prices')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PricesController {
  constructor(private readonly pricesService: PricesService) {}

  @Get()
  @RequirePermissions('prices.read')
  getActive() {
    return this.pricesService.getActivePrices();
  }

  @Get('history')
  @RequirePermissions('prices.read')
  getHistory(@Query('productId') productId?: string) {
    return this.pricesService.getHistory(productId);
  }

  @Post()
  @RequirePermissions('prices.edit')
  updatePrice(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.pricesService.updatePrice(dto, actor.id);
  }
}
