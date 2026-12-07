import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CustomersService } from './customers.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('customers')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @RequirePermissions('customers.read')
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('search') search?: string,
    @Query('customerType') customerType?: string,
    @Query('state') state?: string,
    @Query('municipality') municipality?: string,
    @Query('parish') parish?: string,
  ) {
    return this.customersService.findAll(user, search, { customerType, state, municipality, parish });
  }

  @Get(':id')
  @RequirePermissions('customers.read')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.customersService.findOne(id, user);
  }

  @Post()
  @RequirePermissions('customers.create')
  create(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.customersService.create(dto, actor);
  }

  @Patch(':id')
  @RequirePermissions('customers.edit')
  update(@Param('id') id: string, @Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.customersService.update(id, dto, actor);
  }

  @Post(':id/locations')
  @RequirePermissions('customers.read')
  addLocation(@Param('id') id: string, @Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.customersService.addLocation(id, dto, actor.id);
  }

  @Delete(':id')
  @RequirePermissions('customers.delete')
  remove(@Param('id') id: string, @Query('reason') reason: string | undefined, @CurrentUser() actor: AuthUser) {
    return this.customersService.softDelete(id, actor, reason);
  }

  @Post(':id/reject-delete')
  @RequirePermissions('customers.assign_seller')
  rejectDelete(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.customersService.rejectDelete(id, actor);
  }
}
