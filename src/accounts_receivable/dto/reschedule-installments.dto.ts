import { IsDateString } from 'class-validator';

/** Data do 1º vencimento das parcelas em aberto (YYYY-MM-DD). */
export class RescheduleInstallmentsDto {
  @IsDateString()
  firstDueDate: string;
}
