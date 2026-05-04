import { Module } from '@nestjs/common';
import { TenantsService } from './tenants.service';
import { TenantsController } from './tenants.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tenant } from './entities/tenant.entity';
import { User } from '@/users/entities/user.entity';
import { Store } from '@/stores/entities/store.entity';
import { StoreConfig } from '@/store-configs/entities/store-config.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tenant, User, Store, StoreConfig]),
  ],
  controllers: [TenantsController],
  providers: [TenantsService],
})
export class TenantsModule { }
