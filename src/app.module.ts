import { Module } from '@nestjs/common';
import { ReservationsModule } from './reservations/reservations.module';
import { HealthController } from './health/health.controller';
import { DbService } from './common/db.service';

@Module({
  imports: [ReservationsModule],
  controllers: [HealthController],
  providers: [DbService],
})
export class AppModule {}
