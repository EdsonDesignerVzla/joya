import { Body, Controller, Get, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { SettingsService } from './settings.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { RequireRoles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('settings')
@UseGuards(JwtAuthGuard, PermissionsGuard, RolesGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getSettings() {
    return this.settingsService.getSettings();
  }

  @Patch()
  @RequirePermissions('settings.manage')
  updateSettings(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.settingsService.updateSettings(dto, actor.id);
  }

  @Post('logo')
  @RequirePermissions('settings.manage')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const dir = './uploads/branding';
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          cb(null, `logo-${Date.now()}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  uploadLogo(@UploadedFile() file: Express.Multer.File, @CurrentUser() actor: AuthUser) {
    return this.settingsService.updateSettings({ logoPath: `/uploads/branding/${file.filename}` }, actor.id);
  }

  @Get('backup')
  @RequirePermissions('settings.manage')
  exportBackup(@CurrentUser() actor: AuthUser) {
    return this.settingsService.exportBackupSnapshot(actor.id);
  }

  @Get('db-tables')
  @RequireRoles('ADMIN_MASTER')
  listDbTables() {
    return this.settingsService.listDatabaseTables();
  }

  @Get('db-tables/:tableName')
  @RequireRoles('ADMIN_MASTER')
  inspectDbTable(
    @Param('tableName') tableName: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.settingsService.inspectDatabaseTable(
      tableName,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 25,
    );
  }
}
