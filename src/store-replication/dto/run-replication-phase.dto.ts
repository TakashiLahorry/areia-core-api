import { IsIn, IsUUID } from 'class-validator';

export const REPLICATION_PHASES = [
  'categories',
  'products',
  'customers',
  'paymentForms',
  'paymentPlans',
] as const;
export type ReplicationPhase = (typeof REPLICATION_PHASES)[number];

export class RunReplicationPhaseDto {
  @IsUUID()
  sourceStoreId: string;

  @IsUUID()
  destinationStoreId: string;

  @IsIn(REPLICATION_PHASES)
  phase: ReplicationPhase;
}
