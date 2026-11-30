import { Module } from '@nestjs/common';
import { DeliveryNotesService } from './delivery-notes.service.js';
import { DeliveryNotesController } from './delivery-notes.controller.js';
import { PdfGeneratorService } from './pdf-generator.service.js';
import { CustomersModule } from '../customers/customers.module.js';

@Module({
  imports: [CustomersModule],
  controllers: [DeliveryNotesController],
  providers: [DeliveryNotesService, PdfGeneratorService],
  exports: [DeliveryNotesService],
})
export class DeliveryNotesModule {}
