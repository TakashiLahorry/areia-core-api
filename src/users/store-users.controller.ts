import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { UsersService, AuthUserPayload } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('stores')
export class StoreUsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':storeId/users')
  async list(@Param('storeId') storeId: string, @Req() req: { user: AuthUserPayload }) {
    const users = await this.usersService.findForStoreContext(req.user.tenant, storeId);
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Users retrieved successfully',
      data: users.map((u) => this.usersService.sanitizeUserResponse(u)),
    };
  }

  @Post(':storeId/users')
  async create(
    @Param('storeId') storeId: string,
    @Body() dto: CreateUserDto,
    @Req() req: { user: AuthUserPayload },
  ) {
    const user = await this.usersService.createForStore(storeId, req.user, dto);
    return {
      status: 'SUCCESS',
      code: HttpStatus.CREATED,
      message: 'User created successfully',
      data: user,
    };
  }

  @Patch(':storeId/users/:userId')
  async update(
    @Param('storeId') storeId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateUserDto,
    @Req() req: { user: AuthUserPayload },
  ) {
    const user = await this.usersService.updateStoreUser(storeId, userId, req.user, dto);
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'User updated successfully',
      data: user,
    };
  }

  @Delete(':storeId/users/:userId')
  async remove(
    @Param('storeId') storeId: string,
    @Param('userId') userId: string,
    @Req() req: { user: AuthUserPayload },
  ) {
    await this.usersService.removeStoreUser(storeId, userId, req.user);
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'User deleted successfully',
    };
  }
}
