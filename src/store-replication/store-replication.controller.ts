import { Body, Controller, HttpStatus, Post, Req } from '@nestjs/common';
import { AuthUserPayload } from '@/users/users.service';
import { RunReplicationPhaseDto } from './dto/run-replication-phase.dto';
import { StoreReplicationService } from './store-replication.service';

@Controller('stores/replication')
export class StoreReplicationController {
  constructor(private readonly replicationService: StoreReplicationService) {}

  @Post('run')
  async runPhase(
    @Body() dto: RunReplicationPhaseDto,
    @Req() req: { user: AuthUserPayload },
  ) {
    const data = await this.replicationService.runPhase(
      req.user,
      dto.sourceStoreId,
      dto.destinationStoreId,
      dto.phase,
    );

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Replication phase completed',
      data,
    };
  }
}
