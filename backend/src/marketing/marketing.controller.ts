import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { MarketingService } from './marketing.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('marketing')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class MarketingController {
  constructor(private readonly marketingService: MarketingService) {}

  @Get('materials')
  @RequirePermissions('marketing.read')
  listMaterials() {
    return this.marketingService.listMaterials();
  }

  @Get('dashboard')
  @RequirePermissions('marketing.read')
  getDashboard() {
    return this.marketingService.getDashboard();
  }

  @Put('customers/:customerId/pop')
  @RequirePermissions('marketing.write')
  upsertPop(@Param('customerId') customerId: string, @Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.marketingService.upsertCustomerPop(customerId, dto, actor.id);
  }

  @Post('customers/:customerId/visits')
  @RequirePermissions('marketing.write')
  recordVisit(@Param('customerId') customerId: string, @Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.marketingService.recordVisit(customerId, dto, actor.id);
  }

  @Post('customers/:customerId/photos')
  @RequirePermissions('marketing.write')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const dir = './uploads/marketing';
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          cb(null, `mkt-${Date.now()}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  uploadPhoto(
    @Param('customerId') customerId: string,
    @Body() dto: any,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.marketingService.uploadPhoto(customerId, dto, file, actor.id);
  }
}
