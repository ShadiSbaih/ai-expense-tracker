import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNumber, IsOptional, Min } from 'class-validator';

export class CreateBudgetDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId!: number;

  @ApiProperty({ minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number;

  @ApiPropertyOptional({ enum: ['monthly', 'weekly'], default: 'monthly' })
  @IsOptional()
  @IsIn(['monthly', 'weekly'])
  period?: 'monthly' | 'weekly';

  @ApiPropertyOptional({ format: 'date' })
  @IsOptional()
  @IsDateString()
  startDate?: string;
}

export class UpdateBudgetDto extends PartialType(CreateBudgetDto) {}

export class AnalyzeBudgetsDto {}
