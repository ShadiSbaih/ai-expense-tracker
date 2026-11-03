import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { BudgetAnalysesResponseDto, BudgetResponseDto, MessageResponseDto } from '../common/api-models.js';
import { AiRateLimitGuard } from '../common/ai-rate-limit.guard.js';
import { CurrentUserId } from '../common/current-user.decorator.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { BudgetsService } from './budgets.service.js';
import { CreateBudgetDto, UpdateBudgetDto } from './dto/budget.dto.js';

@ApiTags('budgets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgets: BudgetsService) {}

  @Get()
  @ApiOkResponse({ type: [BudgetResponseDto] })
  list(@CurrentUserId() userId: number) { return this.budgets.list(userId); }

  @Post()
  @ApiBody({ type: CreateBudgetDto })
  @ApiCreatedResponse({ type: BudgetResponseDto })
  create(@CurrentUserId() userId: number, @Body() body: CreateBudgetDto) { return this.budgets.create(userId, body); }

  @Put(':id')
  @ApiBody({ type: UpdateBudgetDto })
  @ApiOkResponse({ type: BudgetResponseDto })
  update(@CurrentUserId() userId: number, @Param('id', ParseIntPipe) id: number, @Body() body: UpdateBudgetDto) { return this.budgets.update(userId, id, body); }

  @Delete(':id')
  @ApiOkResponse({ type: MessageResponseDto })
  remove(@CurrentUserId() userId: number, @Param('id', ParseIntPipe) id: number) { return this.budgets.delete(userId, id); }

  @Post('analyze')
  @ApiOkResponse({ type: BudgetAnalysesResponseDto })
  @UseGuards(AiRateLimitGuard)
  @HttpCode(HttpStatus.OK)
  analyze(@CurrentUserId() userId: number) { return this.budgets.analyze(userId); }
}
