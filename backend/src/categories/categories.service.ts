import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { isUniqueViolation } from '../common/postgres-error.js';
import { CategoriesRepository } from './categories.repository.js';
import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly repository: CategoriesRepository) {}

  list(userId: number) {
    return this.repository.findAll(userId);
  }

  async create(userId: number, input: CreateCategoryDto) {
    try {
      return await this.repository.create(userId, input);
    } catch (error) {
      if (isUniqueViolation(error)) throw new BadRequestException('Category with this name already exists');
      throw error;
    }
  }

  async update(userId: number, id: number, input: UpdateCategoryDto) {
    const category = await this.repository.update(userId, id, input);
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async delete(userId: number, id: number) {
    if (!(await this.repository.delete(userId, id))) throw new NotFoundException('Category not found');
    return { message: 'Category deleted' };
  }
}
