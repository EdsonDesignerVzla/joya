import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { SalesOrdersService } from './sales-orders.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { RequireRoles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('sales-orders')
@UseGuards(JwtAuthGuard, PermissionsGuard, RolesGuard)
export class SalesOrdersController {
  constructor(private readonly salesOrdersService: SalesOrdersService) {}

  @Get()
  @RequirePermissions('notes.read')
  findAll(@CurrentUser() user: AuthUser, @Query('status') status?: string) {
    return this.salesOrdersService.findAll(user, status);
  }

  @Post()
  @RequirePermissions('notes.create')
  create(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.salesOrdersService.createOrder(dto, actor);
  }

  @Post(':id/approve')
  @RequireRoles('SUPERVISOR', 'ADMIN_MASTER')
  approve(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.salesOrdersService.approveOrder(id, actor);
  }

  @Delete(':id')
  @RequireRoles('SUPERVISOR', 'ADMIN_MASTER')
  cancel(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.salesOrdersService.cancelAndDeleteOrder(id, actor);
  }
}
