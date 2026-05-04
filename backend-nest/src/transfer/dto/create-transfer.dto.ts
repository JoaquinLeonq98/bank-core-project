import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
} from 'class-validator';
import { TipoTransfer } from '../enums/tipo-transfer.enum';

export class CreateTransferDto {
  @IsString()
  @IsNotEmpty()
  cuenta!: string;

  @IsEnum(TipoTransfer)
  tipo!: TipoTransfer;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  monto!: number;
}
