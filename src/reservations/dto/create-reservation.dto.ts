import { IsString, IsInt, Length, Min, IsOptional, IsNumber, IsEnum, IsISO8601 } from 'class-validator';
import { Type } from 'class-transformer';

export enum ReservationStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

export class CreateReservationDto {
  @IsString() routeId!: string;
  @IsString() driverId!: string;
  @IsString() passengerId!: string;

  @Type(() => Number)
  @IsInt() @Min(1) seats!: number;

  @Type(() => Number)
  @IsNumber() price!: number;

  @IsOptional() @IsEnum(ReservationStatus) status?: ReservationStatus;
  @IsOptional() @IsISO8601() pickupAt?: string;
  @IsOptional() @IsString() notes?: string;
  
  // CAMBIA ESTO de 45 a 5 dígitos
  @Length(5, 5, { message: 'code debe tener 5 dígitos' })
  code?: string;
}
