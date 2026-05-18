import type { ReplicationPhase } from './dto/run-replication-phase.dto';

export interface ReplicationPhaseResult {
  phase: ReplicationPhase;
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
}
