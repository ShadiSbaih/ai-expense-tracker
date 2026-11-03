import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export class GenerateInsightDto {
  @ApiProperty({ enum: ['monthly_summary', 'budget_alert', 'savings_tips'] })
  @IsIn(['monthly_summary', 'budget_alert', 'savings_tips'])
  type!: 'monthly_summary' | 'budget_alert' | 'savings_tips';

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number;
}
