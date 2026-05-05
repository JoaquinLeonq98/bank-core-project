import { IsDateString, IsOptional } from 'class-validator';

/** Día contable en calendario UTC (YYYY-MM-DD). */
export class CierreRequestDto {
  @IsOptional()
  @IsDateString()
  fecha?: string;
}
