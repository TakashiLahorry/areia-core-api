import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { TenantsModule } from './tenants/tenants.module';
import { UsersModule } from './users/users.module';
import { StoresModule } from './stores/stores.module';
import { CategoriesModule } from './categories/categories.module';
import { ProductsModule } from './products/products.module';
import { ProductVariantsModule } from './product-variants/product-variants.module';
import { CustomersModule } from './customers/customers.module';
import { OrdersModule } from './orders/orders.module';
import { OrderItemsModule } from './order-items/order-items.module';
import { AuthModule } from './auth/auth.module';
import { UploadModule } from './common/upload/upload.module';
import { StoreConfigsModule } from './store-configs/store-configs.module';
import { PaymentFormsModule } from './payment-forms/payment-forms.module';
import { PaymentsModule } from './payments/payments.module';
import { PaymentInfosModule } from './payment-infos/payment-infos.module';
import { DocumentsModule } from './documents/documents.module';
import { LicenseModule } from './license/license.module';
import { AccountsReceivableModule } from './accounts_receivable/accounts_receivable.module';
import { AccountsReceivableInfoModule } from './accounts_receivable_info/accounts_receivable_info.module';
import { PaymentPlansModule } from './payment_plans/payment_plans.module';
import { MercadopagoModule } from './gateways/mercadopago/mercadopago.module';
import { RealtimeModule } from './realtime/realtime.module';
import { StoreReplicationModule } from './store-replication/store-replication.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),

    DatabaseModule,
    TenantsModule,
    UsersModule,
    StoresModule,
    CategoriesModule,
    ProductsModule,
    ProductVariantsModule,
    CustomersModule,
    OrdersModule,
    OrderItemsModule,
    AuthModule,
    UploadModule,
    StoreConfigsModule,
    PaymentFormsModule,
    PaymentsModule,
    PaymentInfosModule,
    DocumentsModule,
    LicenseModule,
    AccountsReceivableModule,
    AccountsReceivableInfoModule,
    PaymentPlansModule,
    MercadopagoModule,
    RealtimeModule,
    StoreReplicationModule,
  ],

  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule { }
