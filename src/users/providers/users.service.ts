import { handleError } from '@/common/error-handlers/error.handler';
import { ActiveUserData } from '@/common/interfaces/active-user-data.interface';
import { PaginationProvider } from '@/common/pagination/providers/pagination.provider';
import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { CreateUserDto } from '../dtos/create-user.dto';
import { UpdateCurrentUserDto } from '../dtos/update-current-user.dto';
import { User } from '../entities/user.entity';
import { CreateUserProvider } from './create-user.provider';
import { UpdateUserProvider } from './update-user.provider';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly createUserProvider: CreateUserProvider,
    private readonly updateUserProvider: UpdateUserProvider,
    private readonly paginationProvider: PaginationProvider,
  ) {}

  async findById(
    id: number,
    relations: string[] = [],
    where: FindOptionsWhere<User> = {},
    throwUnauthorized: boolean = false,
  ) {
    try {
      if (id) {
        let user = await this.usersRepository.findOne({
          where: { id: id, ...where },
          relations,
        });

        if (!user) {
          if (throwUnauthorized) {
            throw new UnauthorizedException('User not found');
          } else {
            throw new NotFoundException('User not found');
          }
        }

        return user;
      } else {
        if (throwUnauthorized) {
          throw new UnauthorizedException('User not found');
        } else {
          throw new NotFoundException('User not found');
        }
      }
    } catch (err) {
      handleError(err);
    }
  }

  async createUser(createUserDto: CreateUserDto) {
    return await this.createUserProvider.execute(createUserDto);
  }

  async updateUser(
    updateUserDto: UpdateCurrentUserDto,
    activeUser: ActiveUserData,
  ) {
    return await this.updateUserProvider.execute(updateUserDto, activeUser);
  }
}
