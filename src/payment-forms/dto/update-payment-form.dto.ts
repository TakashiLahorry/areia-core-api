import { PartialType } from '@nestjs/mapped-types';
import { CreatePaymentFormDto } from './create-payment-form.dto';

export class UpdatePaymentFormDto extends PartialType(CreatePaymentFormDto) {}
