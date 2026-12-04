import { Module } from '@nestjs/common';
import { BookingsController, SpacesController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [BookingsController, SpacesController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
