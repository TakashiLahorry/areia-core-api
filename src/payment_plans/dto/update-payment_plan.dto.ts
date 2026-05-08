import { PartialType } from '@nestjs/mapped-types';
import { CreatePaymentPlanDto } from './create-payment_plan.dto';

export class UpdatePaymentPlanDto extends PartialType(CreatePaymentPlanDto) {}
