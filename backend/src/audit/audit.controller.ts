import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { AuditService } from './audit.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';

@Controller('audit')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermissions('audit.read')
  findAll(
    @Query('entity') entity?: string,
    @Query('userId') userId?: string,
    @Query('action') action?: string,
    @Query('limit') limit?: string,
  ) {
    return this.auditService.findAll({
      entity,
      userId,
      action,
      limit: limit ? parseInt(limit, 10) : 500,
    });
  }

  @Get('pdf')
  @RequirePermissions('audit.read')
  async exportPdf(
    @Query('entity') entity?: string,
    @Query('userId') userId?: string,
    @Query('action') action?: string,
    @Res() res?: Response,
  ) {
    const buffer = await this.auditService.exportHistoryPdf({ entity, userId, action });
    res!.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="auditoria-joya-${new Date().toISOString().slice(0, 10)}.pdf"`,
      'Content-Length': buffer.length,
    });
    res!.send(buffer);
  }
}
