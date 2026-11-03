import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { isUniqueViolation } from '../common/postgres-error.js';
import { AuthRepository } from './auth.repository.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly jwt: JwtService,
  ) {}

  async register(input: RegisterDto) {
    if (input.password.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }
    try {
      const user = await this.repository.createUser({
        name: input.name,
        email: input.email,
        passwordHash: await hash(input.password, 10),
        currency: input.currency ?? 'USD',
      });
      return { user, token: await this.jwt.signAsync({ userId: user.id }) };
    } catch (error) {
      if (isUniqueViolation(error)) throw new BadRequestException('Email already registered');
      throw error;
    }
  }

  async login(input: LoginDto) {
    const [user] = await this.repository.findByEmail(input.email);
    if (!user || !(await compare(input.password, user.passwordHash))) {
      throw new BadRequestException('Invalid credentials');
    }
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      currency: user.currency,
    };
    return { user: safeUser, token: await this.jwt.signAsync({ userId: user.id }) };
  }

  async getMe(userId: number) {
    const [user] = await this.repository.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
