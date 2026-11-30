import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuditModule } from './audit/audit.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { ProductsModule } from './products/products.module.js';
import { InventoryModule } from './inventory/inventory.module.js';
import { PricesModule } from './prices/prices.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { DeliveryNotesModule } from './delivery-notes/delivery-notes.module.js';
import { SalesOrdersModule } from './sales-orders/sales-orders.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { MarketingModule } from './marketing/marketing.module.js';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { ReportsModule } from './reports/reports.module.js';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    NotificationsModule,
    AuthModule,
    UsersModule,
    SettingsModule,
    ProductsModule,
    InventoryModule,
    PricesModule,
    CustomersModule,
    DeliveryNotesModule,
    SalesOrdersModule,
    PaymentsModule,
    MarketingModule,
    AnalyticsModule,
    ReportsModule,
  ],
})
export class AppModule {}
