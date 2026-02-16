import { Auth } from '@/auths/decorators/auth.decorator';
import { AuthType } from '@/auths/enums/auth-type.enum';
import { ActiveUser } from '@/common/decorators/active-user.decorator';
import type { ActiveUserData } from '@/common/interfaces/active-user-data.interface';
import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Post,
  Put,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateUserDto } from './dtos/create-user.dto';
import { UpdateCurrentUserDto } from './dtos/update-current-user.dto';
import { UsersService } from './providers/users.service';

@UseInterceptors(ClassSerializerInterceptor)
@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({
    status: 201,
    description: 'User created successfully',
  })
  @ApiBody({ type: CreateUserDto })
  @Auth(AuthType.None)
  @Post('/sign-up')
  async createUser(@Body() createUserDto: CreateUserDto) {
    return await this.usersService.createUser(createUserDto);
  }

  @ApiOperation({ summary: 'Update a user' })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully',
  })
  @ApiBody({ type: UpdateCurrentUserDto })
  @ApiBearerAuth()
  @Put('update-user/current')
  async updateUser(
    @Body() updateUserDto: UpdateCurrentUserDto,
    @ActiveUser() activeUser: ActiveUserData,
  ) {
    return await this.usersService.updateUser(updateUserDto, activeUser);
  }
}
