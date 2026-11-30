import { Body, Controller, Delete, Get, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions('users.manage')
  findAll() {
    return this.usersService.findAll();
  }

  @Get('sellers')
  findSellers() {
    return this.usersService.findSellers();
  }

  @Get('meta')
  @RequirePermissions('users.manage')
  listMeta() {
    return this.usersService.listMeta();
  }

  @Get('sessions')
  @RequirePermissions('users.manage')
  listSessions() {
    return this.usersService.listSessions();
  }

  @Post()
  @RequirePermissions('users.manage')
  create(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.usersService.create(dto, actor.id);
  }

  @Patch(':id')
  @RequirePermissions('users.manage')
  update(@Param('id') id: string, @Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.usersService.update(id, dto, actor.id);
  }

  @Post(':id/reset-password')
  @RequirePermissions('users.manage')
  resetPassword(
    @Param('id') id: string,
    @Body('newPassword') newPassword: string,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.usersService.resetPassword(id, newPassword, actor.id);
  }

  @Put(':id/permissions')
  @RequirePermissions('users.manage')
  setPermissions(
    @Param('id') id: string,
    @Body('overrides') overrides: Array<{ permissionId: string; granted: boolean }>,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.usersService.setUserPermissions(id, overrides || [], actor.id);
  }

  @Patch('sessions/:sessionId/revoke')
  @RequirePermissions('users.manage')
  revokeSession(@Param('sessionId') sessionId: string, @CurrentUser() actor: AuthUser) {
    return this.usersService.revokeSession(sessionId, actor.id);
  }

  @Delete(':id')
  @RequirePermissions('users.manage')
  remove(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.usersService.deleteUser(id, actor.id);
  }
}
