import { Module } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { ReservationsController } from './reservations.controller';
import { DbService } from '../common/db.service';

@Module({
  controllers: [ReservationsController],
  providers: [ReservationsService, DbService],
})
export class ReservationsModule {}
