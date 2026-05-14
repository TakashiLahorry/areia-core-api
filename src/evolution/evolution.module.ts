import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EvolutionService } from './evolution.service';
import { StoresEvolutionController } from './stores-evolution.controller';
import { PlatformMessagingController } from './platform-messaging.controller';
import { StoreSupportMessagingController } from './store-support-messaging.controller';
import { StoresModule } from '@/stores/stores.module';

@Module({
  imports: [ConfigModule, StoresModule],
  controllers: [
    StoresEvolutionController,
    PlatformMessagingController,
    StoreSupportMessagingController,
  ],
  providers: [EvolutionService],
  exports: [EvolutionService],
})
export class EvolutionModule {}
