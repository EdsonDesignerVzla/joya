import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { ProductsService } from './products.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('products')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @RequirePermissions('products.read')
  findAll(@Query('includeInactive') includeInactive?: string) {
    return this.productsService.findAll(includeInactive === 'true');
  }

  @Get(':id')
  @RequirePermissions('products.read')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Post()
  @RequirePermissions('products.manage')
  create(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.productsService.create(dto, actor.id);
  }

  @Patch(':id')
  @RequirePermissions('products.manage')
  update(@Param('id') id: string, @Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.productsService.update(id, dto, actor.id);
  }

  @Post(':id/images')
  @RequirePermissions('products.manage')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const dir = './uploads/products';
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          cb(null, `prod-${Date.now()}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  uploadImage(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('isPrimary') isPrimary: string | undefined,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.productsService.addImage(
      id,
      `/uploads/products/${file.filename}`,
      file.originalname,
      isPrimary !== 'false',
      actor.id,
    );
  }

  @Put(':id/technical-sheet')
  @RequirePermissions('products.manage')
  updateTechnicalSheet(@Param('id') id: string, @Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.productsService.updateTechnicalSheet(id, dto, actor.id);
  }

  @Post(':id/technical-sheet/pdf')
  @RequirePermissions('products.manage')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const dir = './uploads/tech-sheets';
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          cb(null, `sheet-${Date.now()}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  uploadTechSheetPdf(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.productsService.updateTechnicalSheet(
      id,
      { pdfPath: `/uploads/tech-sheets/${file.filename}` },
      actor.id,
    );
  }
}
