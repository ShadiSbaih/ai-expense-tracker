import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty() id!: number;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) currency?: string | null;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true }) created_at?: string | null;
}

export class AuthResponseDto {
  @ApiProperty({ type: UserResponseDto }) user!: UserResponseDto;
  @ApiProperty() token!: string;
}

export class CategoryResponseDto {
  @ApiProperty() id!: number;
  @ApiProperty() user_id!: number;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: ['income', 'expense'] }) type!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) icon?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) color?: string | null;
  @ApiProperty() is_default!: boolean;
  @ApiPropertyOptional({ type: String, format: 'date-time' }) created_at?: string;
}

export class TransactionResponseDto {
  @ApiProperty() id!: number;
  @ApiProperty() user_id!: number;
  @ApiPropertyOptional({ type: Number, nullable: true }) category_id?: number | null;
  @ApiProperty({ type: String, description: 'PostgreSQL NUMERIC serialized as a decimal string' }) amount!: string;
  @ApiProperty({ enum: ['income', 'expense'] }) type!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) description?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) notes?: string | null;
  @ApiProperty({ format: 'date' }) transaction_date!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) category_name?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) category_icon?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) category_color?: string | null;
  @ApiPropertyOptional({ type: String, format: 'date-time' }) created_at?: string;
}

export class BudgetResponseDto {
  @ApiProperty() id!: number;
  @ApiProperty() user_id!: number;
  @ApiProperty() category_id!: number;
  @ApiProperty({ type: String, description: 'PostgreSQL NUMERIC serialized as a decimal string' }) amount!: string;
  @ApiProperty({ enum: ['monthly', 'weekly'] }) period!: string;
  @ApiProperty({ format: 'date' }) start_date!: string;
  @ApiPropertyOptional() category_name?: string;
  @ApiPropertyOptional({ type: String, nullable: true }) category_icon?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) category_color?: string | null;
  @ApiPropertyOptional({ type: String, description: 'PostgreSQL NUMERIC serialized as a decimal string' }) spent?: string;
  @ApiPropertyOptional({ type: String, format: 'date-time' }) created_at?: string;
}

export class MessageResponseDto {
  @ApiProperty() message!: string;
}

export class DashboardSummaryResponseDto {
  @ApiProperty() incomeThisMonth!: number;
  @ApiProperty() expenseThisMonth!: number;
  @ApiProperty() balance!: number;
  @ApiProperty() savingsRate!: number;
  @ApiProperty() incomeDelta!: number;
  @ApiProperty() expenseDelta!: number;
}

export class MonthlyTrendResponseDto {
  @ApiProperty({ example: '2026-11' }) month!: string;
  @ApiProperty({ type: String, description: 'PostgreSQL NUMERIC serialized as a decimal string' }) income!: string;
  @ApiProperty({ type: String, description: 'PostgreSQL NUMERIC serialized as a decimal string' }) expense!: string;
}

export class CategoryBreakdownResponseDto {
  @ApiProperty() category_id!: number;
  @ApiProperty() category_name!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) category_icon?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) category_color?: string | null;
  @ApiProperty({ type: String, description: 'PostgreSQL NUMERIC serialized as a decimal string' }) total!: string;
  @ApiProperty({ type: String, description: 'PostgreSQL COUNT serialized as a decimal string' }) transaction_count!: string;
}

export class InsightResponseDto {
  @ApiProperty() id!: number;
  @ApiProperty() user_id!: number;
  @ApiProperty({ enum: ['monthly_summary', 'budget_alert', 'savings_tips'] }) insight_type!: string;
  @ApiPropertyOptional({ type: String, format: 'date', nullable: true }) period_start?: string | null;
  @ApiPropertyOptional({ type: String, format: 'date', nullable: true }) period_end?: string | null;
  @ApiProperty({ type: Object, additionalProperties: true }) content_json!: Record<string, unknown>;
  @ApiProperty({ format: 'date-time' }) created_at!: string;
}

export class BudgetAnalysisDto {
  @ApiProperty() budgetId!: number;
  @ApiProperty({ enum: ['good', 'caution', 'concerning'] }) status!: string;
  @ApiProperty() message!: string;
}

export class BudgetAnalysesResponseDto {
  @ApiProperty({ type: [BudgetAnalysisDto] }) analyses!: BudgetAnalysisDto[];
}

export class TransactionAnalysisResponseDto {
  @ApiProperty() insight!: string;
  @ApiProperty() highlight!: string;
}
