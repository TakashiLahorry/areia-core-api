import { PartialType } from '@nestjs/mapped-types';
import { CreateStoreConfigDto } from './create-store-config.dto';

export class UpdateStoreConfigDto extends PartialType(CreateStoreConfigDto) {}
