import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { StoreUsersController } from './store-users.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Tenant } from '@/tenants/entities/tenant.entity';
import { Store } from '@/stores/entities/store.entity';
import { EmailModule } from '@/common/email/email.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Tenant, Store]),
    EmailModule,
  ],
  controllers: [StoreUsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
