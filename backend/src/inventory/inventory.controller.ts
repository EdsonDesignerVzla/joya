import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { InventoryService } from './inventory.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { RequirePermissions } from '../auth/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator.js';

@Controller('inventory')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @RequirePermissions('inventory.read')
  getSummary() {
    return this.inventoryService.getSummary();
  }

  @Get('movements')
  @RequirePermissions('inventory.read')
  getMovements(
    @Query('productId') productId?: string,
    @Query('movementType') movementType?: string,
    @Query('limit') limit?: string,
  ) {
    return this.inventoryService.getMovements({
      productId,
      movementType,
      limit: limit ? parseInt(limit, 10) : 100,
    });
  }

  @Post('entry')
  @RequirePermissions('inventory.entry')
  registerEntry(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.inventoryService.registerEntry(dto, actor.id);
  }

  @Post('open-box')
  @RequirePermissions('inventory.open_box')
  openBoxes(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.inventoryService.openBoxes(dto, actor.id);
  }

  @Post('adjust')
  @RequirePermissions('inventory.adjust')
  adjust(@Body() dto: any, @CurrentUser() actor: AuthUser) {
    return this.inventoryService.adjustInventory(dto, actor.id);
  }
}
