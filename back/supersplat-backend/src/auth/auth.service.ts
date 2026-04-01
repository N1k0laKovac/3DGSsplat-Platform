import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { username, password, email } = registerDto;

    const existingUser = await this.userRepository.findOne({ where: { username } });
    if (existingUser) {
      throw new UnauthorizedException('用户名已存在');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = this.userRepository.create({
      username,
      password_hash: hashedPassword,
      email,
      role: 'user',
    });

    await this.userRepository.save(user);
    return this.login({ username, password });
  }

  async login(loginDto: LoginDto) {
  const { username, password } = loginDto;

  const user = await this.userRepository.findOne({ where: { username } });

  if (!user) {
    throw new UnauthorizedException('用户名或密码错误');
  }

  // 使用 bcrypt 验证密码
  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new UnauthorizedException('用户名或密码错误');
  }

  const payload = { 
    sub: user.id, 
    username: user.username, 
    role: user.role 
  };

  const token = this.jwtService.sign(payload);

  return {
    access_token: token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      email: user.email,
    },
  };
}
}