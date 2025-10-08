import {
  Controller,
  Get,
  Search,
  Post,
  Patch,
  Delete,
  Param,
  Body,
} from '@nestjs/common';
import { Query } from '@nestjs/common';
import { PlayersService } from './players.service';

@Controller('players')
export class PlayersController {
  constructor(private readonly service: PlayersService) {}

  @Get('search')
  search(@Query('q') query: string) {
    if (!query || query.trim() === '') return [];
    return this.service.search(query);
  }

  @Get()
  getAll() {
    return this.service.findAll();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() data) {
    return this.service.create(data);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data) {
    return this.service.update(id, data);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.service.delete(id);
  }
}
