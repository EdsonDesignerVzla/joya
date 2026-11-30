import { Module } from '@nestjs/common';
import { CustomersService } from './customers.service.js';
import { CustomersController } from './customers.controller.js';
import { JoyascoreService } from './joyascore.service.js';

@Module({
  controllers: [CustomersController],
  providers: [CustomersService, JoyascoreService],
  exports: [CustomersService, JoyascoreService],
})
export class CustomersModule {}
