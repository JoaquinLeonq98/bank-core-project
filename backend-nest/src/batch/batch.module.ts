import { Module } from '@nestjs/common';
import { TransferModule } from '../transfer/transfer.module';
import { BatchController } from './batch.controller';
import { BatchService } from './batch.service';

@Module({
  imports: [TransferModule],
  controllers: [BatchController],
  providers: [BatchService],
})
export class BatchModule {}
