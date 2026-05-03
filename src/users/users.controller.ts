import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Post()
  async create(
    @Param('id') id: string, @Body()
    createUserDto: CreateUserDto
  ) {
    const user = await this.usersService.create(id, createUserDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "User created successfully",
      data: user,
    };
  }

  @Get()
  async findAll(
    @Param('id') id: string
  ) {
    const users = await this.usersService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Users retrieved successfully",
      data: users,
    };
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string
  ) {
    const user = await this.usersService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "User retrieved successfully",
      data: user,
    };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto
  ) {
    const user = await this.usersService.update(id, updateUserDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "User updated successfully",
      data: user,
    };
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string
  ) {
    await this.usersService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "User deleted successfully",
    };
  }
}
