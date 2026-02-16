import { forwardRef, Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './providers/users.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { AuthsModule } from '@/auths/auths.module';
import { CreateUserProvider } from './providers/create-user.provider';
import { UpdateUserProvider } from './providers/update-user.provider';
import { PaginationProvider } from '@/common/pagination/providers/pagination.provider';

@Module({
  imports: [TypeOrmModule.forFeature([User]), forwardRef(() => AuthsModule)],
  controllers: [UsersController],
  providers: [
    UsersService,
    CreateUserProvider,
    UpdateUserProvider,
    PaginationProvider,
  ],
  exports: [UsersService],
})
export class UsersModule {}
