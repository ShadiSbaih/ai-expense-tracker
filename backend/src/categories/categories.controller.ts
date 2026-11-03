import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CategoryResponseDto, MessageResponseDto } from '../common/api-models.js';
import { CurrentUserId } from '../common/current-user.decorator.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { CategoriesService } from './categories.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@ApiTags('categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOkResponse({ type: [CategoryResponseDto] })
  list(@CurrentUserId() userId: number) { return this.categories.list(userId); }

  @Post()
  @ApiBody({ type: CreateCategoryDto })
  @ApiCreatedResponse({ type: CategoryResponseDto })
  create(@CurrentUserId() userId: number, @Body() body: CreateCategoryDto) { return this.categories.create(userId, body); }

  @Put(':id')
  @ApiBody({ type: UpdateCategoryDto })
  @ApiOkResponse({ type: CategoryResponseDto })
  update(@CurrentUserId() userId: number, @Param('id', ParseIntPipe) id: number, @Body() body: UpdateCategoryDto) {
    return this.categories.update(userId, id, body);
  }

  @Delete(':id')
  @ApiOkResponse({ type: MessageResponseDto })
  remove(@CurrentUserId() userId: number, @Param('id', ParseIntPipe) id: number) { return this.categories.delete(userId, id); }
}
