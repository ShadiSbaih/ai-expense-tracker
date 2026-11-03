import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import type { AuthRepository } from './auth.repository.js';
import type { JwtService } from '@nestjs/jwt';

describe('AuthService', () => {
  let createdInput: Record<string, unknown> | undefined;
  let signedPayload: Record<string, unknown> | undefined;
  let findByEmailResult: Array<Record<string, unknown>>;
  let findByIdResult: Array<Record<string, unknown>>;
  let service: AuthService;

  beforeEach(() => {
    createdInput = undefined;
    signedPayload = undefined;
    findByEmailResult = [];
    findByIdResult = [];
    const repository = {
      createUser: async (input: Record<string, unknown>) => {
        createdInput = input;
        return { id: 7, name: 'Taylor', email: 'taylor@example.com', currency: 'USD', created_at: new Date() };
      },
      findByEmail: async () => findByEmailResult,
      findById: async () => findByIdResult,
    };
    const jwt = {
      signAsync: async (payload: Record<string, unknown>) => {
        signedPayload = payload;
        return 'signed-jwt';
      },
    };
    service = new AuthService(repository as unknown as AuthRepository, jwt as unknown as JwtService);
  });

  it('creates a user with the default currency and signs a user token', async () => {
    const result = await service.register({
      name: 'Taylor', email: 'taylor@example.com', password: 'secret1',
    });

    assert.equal(createdInput?.currency, 'USD');
    assert.equal(createdInput?.email, 'taylor@example.com');
    assert.deepEqual(signedPayload, { userId: 7 });
    assert.equal(result.token, 'signed-jwt');
    assert.equal(result.user.id, 7);
  });

  it('rejects short passwords with the existing message', async () => {
    await assert.rejects(
      service.register({ name: 'Taylor', email: 'taylor@example.com', password: '123' }),
      (error: unknown) => error instanceof BadRequestException && error.message === 'Password must be at least 6 characters',
    );
    assert.equal(createdInput, undefined);
  });

  it('returns one invalid-credentials error for unknown email addresses', async () => {
    await assert.rejects(
      service.login({ email: 'missing@example.com', password: 'secret1' }),
      (error: unknown) => error instanceof BadRequestException && error.message === 'Invalid credentials',
    );
  });

  it('returns not found for deleted user tokens', async () => {
    await assert.rejects(
      service.getMe(999),
      (error: unknown) => error instanceof NotFoundException && error.message === 'User not found',
    );
  });
});
