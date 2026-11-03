import 'reflect-metadata';
import { writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { RequestMethod } from '@nestjs/common';
import { AppModule } from './app.module.js';

async function exportOpenApi(): Promise<void> {
  process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/ai_expense_tracker';
  process.env.JWT_SECRET ??= 'openapi-export-only-secret-at-least-32-characters';
  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix('api', {
    exclude: [
      { path: '', method: RequestMethod.GET },
      { path: 'health', method: RequestMethod.GET },
    ],
  });
  const documentConfig = new DocumentBuilder()
    .setTitle('AI Expense Tracker API')
    .setDescription('API contract for the AI Expense Tracker')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, documentConfig);
  await writeFile('openapi.json', JSON.stringify(document, null, 2));
  await app.close();
}

void exportOpenApi();
