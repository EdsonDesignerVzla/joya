import { Body, Controller, Get, Param, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { PaymentsService } from './payments.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { RequireRoles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('payments')
@UseGuards(JwtAuthGuard, PermissionsGuard, RolesGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('receivables')
  @RequirePermissions('payments.read')
  listReceivables(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
    @Query('customerId') customerId?: string,
  ) {
    return this.paymentsService.listAccountsReceivable(user, { status, customerId });
  }

  @Get()
  @RequirePermissions('payments.read')
  listPayments(
    @CurrentUser() user: AuthUser,
    @Query('customerId') customerId?: string,
    @Query('status') status?: string,
  ) {
    return this.paymentsService.listPayments(user, customerId, status);
  }

  @Post(':id/approve')
  @RequireRoles('SUPERVISOR', 'ADMIN_MASTER')
  approvePayment(
    @Param('id') id: string,
    @Body() dto: { approvedAmount?: number; adjustmentNote?: string },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.paymentsService.approvePayment(id, dto, actor);
  }

  @Post(':id/reject')
  @RequireRoles('SUPERVISOR', 'ADMIN_MASTER')
  rejectPayment(
    @Param('id') id: string,
    @Body('reason') reason: string,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.paymentsService.rejectPayment(id, reason, actor);
  }

  @Post()
  @RequirePermissions('payments.create')
  @UseInterceptors(
    FileInterceptor('evidence', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const dir = './uploads/payments';
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          cb(null, `pay-${Date.now()}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  registerPayment(
    @Body() dto: any,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.paymentsService.registerPayment(dto, file, actor);
  }
}
