import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { DeliveryNotesService } from './delivery-notes.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('delivery-notes')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DeliveryNotesController {
  constructor(private readonly deliveryNotesService: DeliveryNotesService) {}

  @Get()
  @RequirePermissions('notes.read')
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
    @Query('customerId') customerId?: string,
    @Query('sellerId') sellerId?: string,
  ) {
    return this.deliveryNotesService.findAll(user, { status, customerId, sellerId });
  }

  @Get(':id')
  @RequirePermissions('notes.read')
  findOne(@Param('id') id: string) {
    return this.deliveryNotesService.findOne(id);
  }

  @Post()
  @RequirePermissions('notes.create')
  create(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.deliveryNotesService.createAndConfirm(dto, actor);
  }

  @Post('historical-debt')
  @RequirePermissions('notes.create')
  createHistoricalDebt(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.deliveryNotesService.createHistoricalDebt(dto, actor);
  }

  @Post(':id/cancel')
  @RequirePermissions('notes.cancel')
  cancel(@Param('id') id: string, @Body('reason') reason: string, @CurrentUser() actor: AuthUser) {
    return this.deliveryNotesService.cancelNote(id, reason, actor);
  }
}
