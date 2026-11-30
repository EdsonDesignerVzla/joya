import { Module } from '@nestjs/common';
import { SalesOrdersService } from './sales-orders.service.js';
import { SalesOrdersController } from './sales-orders.controller.js';
import { DeliveryNotesModule } from '../delivery-notes/delivery-notes.module.js';
import { PdfGeneratorService } from '../delivery-notes/pdf-generator.service.js';

@Module({
  imports: [DeliveryNotesModule],
  controllers: [SalesOrdersController],
  providers: [SalesOrdersService, PdfGeneratorService],
})
export class SalesOrdersModule {}
