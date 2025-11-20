import { PartialType } from '@nestjs/mapped-types';
import { CreateReservationDto, ReservationStatus } from './create-reservation.dto';
import { IsOptional, IsEnum, IsISO8601, IsString, IsInt, Min, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateReservationDto extends PartialType(CreateReservationDto) {
  @IsOptional() @IsEnum(ReservationStatus) status?: ReservationStatus;
  @IsOptional() @IsISO8601() pickupAt?: string;
  @IsOptional() @IsString() notes?: string;

  @IsOptional() @Type(() => Number)
  @IsInt() @Min(1) seats?: number;

  @IsOptional() @Type(() => Number)
  @IsNumber() price?: number;
}
