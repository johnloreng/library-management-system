import { IsInt, Min, IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBookingDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  spaceId!: number;

  @IsOptional()
  @IsString()
  date?: string;

  @IsString()
  @IsNotEmpty()
  startTime!: string;

  @IsString()
  @IsNotEmpty()
  endTime!: string;

  @IsOptional()
  @IsString()
  purpose?: string;
}

