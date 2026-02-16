import { Auth } from '@/auths/entities/auth.entity';
import { AuthsService } from '@/auths/providers/auths.service';
import { handleError } from '@/common/error-handlers/error.handler';
import {
  BadRequestException,
  forwardRef,
  Inject,
  Injectable,
  RequestTimeoutException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreateUserDto } from '../dtos/create-user.dto';
import { User } from '../entities/user.entity';

@Injectable()
export class CreateUserProvider {
  constructor(
    private dataSource: DataSource,
    @Inject(forwardRef(() => AuthsService))
    private readonly authService: AuthsService,
  ) {}

  async execute(createUserDto: CreateUserDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    try {
      // Connect the query ryunner to the datasource
      await queryRunner.connect();
      // Start the transaction
      await queryRunner.startTransaction();
    } catch (error) {
      throw new RequestTimeoutException('Could not connect to the database');
    }
    try {
      const oldUser = await queryRunner.manager.findOne(User, {
        where: { email: createUserDto.email },
      });

      if (oldUser) {
        throw new BadRequestException('User already exists');
      }

      let user: User | null = null;

      try {
        user = queryRunner.manager.create(User, {
          name: createUserDto.name,
          email: createUserDto.email,
        });
        user = await queryRunner.manager.save(user);
      } catch (error) {
        throw new RequestTimeoutException('Failed to create user record');
      }

      let auth: Auth | null = null;
      try {
        auth = await this.authService.createAuth(
          {
            email: createUserDto.email,
            password: createUserDto.password,
            user: user,
          },
          queryRunner,
        );
      } catch (error) {
        throw error;
      }

      await queryRunner.commitTransaction();
      return 'User created successfully';
    } catch (err) {
      await queryRunner.rollbackTransaction();
      handleError(err);
    } finally {
      await queryRunner.release();
    }
  }
}
