import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MessageResponseDto, TransactionAnalysisResponseDto, TransactionResponseDto } from '../common/api-models.js';
import { AiRateLimitGuard } from '../common/ai-rate-limit.guard.js';
import { CurrentUserId } from '../common/current-user.decorator.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { TransactionsService } from './transactions.service.js';
import { AnalyzeTransactionsDto, CreateTransactionDto, TransactionQueryDto, UpdateTransactionDto } from './dto/transaction.dto.js';

@ApiTags('transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Get()
  @ApiQuery({ type: TransactionQueryDto })
  @ApiOkResponse({ type: [TransactionResponseDto] })
  list(@CurrentUserId() userId: number, @Query() query: TransactionQueryDto) { return this.transactions.list(userId, query); }

  @Post()
  @ApiBody({ type: CreateTransactionDto })
  @ApiCreatedResponse({ type: TransactionResponseDto })
  create(@CurrentUserId() userId: number, @Body() body: CreateTransactionDto) { return this.transactions.create(userId, body); }

  @Post('analyze')
  @ApiBody({ type: AnalyzeTransactionsDto })
  @ApiOkResponse({ type: TransactionAnalysisResponseDto })
  @UseGuards(AiRateLimitGuard)
  @HttpCode(HttpStatus.OK)
  analyze(@CurrentUserId() userId: number, @Body() body: AnalyzeTransactionsDto) { return this.transactions.analyze(userId, body); }

  @Get(':id')
  @ApiOkResponse({ type: TransactionResponseDto })
  get(@CurrentUserId() userId: number, @Param('id', ParseIntPipe) id: number) { return this.transactions.get(userId, id); }

  @Put(':id')
  @ApiBody({ type: UpdateTransactionDto })
  @ApiOkResponse({ type: TransactionResponseDto })
  update(@CurrentUserId() userId: number, @Param('id', ParseIntPipe) id: number, @Body() body: UpdateTransactionDto) { return this.transactions.update(userId, id, body); }

  @Delete(':id')
  @ApiOkResponse({ type: MessageResponseDto })
  remove(@CurrentUserId() userId: number, @Param('id', ParseIntPipe) id: number) { return this.transactions.delete(userId, id); }
}
