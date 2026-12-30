import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { config } from '../config';
import { ChangeDto, HoldDto, ListOrdersQuery } from './dto';
import { OrdersService } from './orders.service';

// Like a Spring @RestController: it only handles HTTP. The rules live in the domain.
@Controller('api')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get('today')
  today() {
    return { today: config.today, dailyCapacity: config.dailyCapacity };
  }

  @Get('orders')
  list(@Query() query: ListOrdersQuery) {
    return this.orders.list(query);
  }

  @Get('priorities')
  priorities() {
    return this.orders.priorities();
  }

  @Get('orders/:reference')
  get(@Param('reference') reference: string) {
    return this.orders.get(reference);
  }

  @Post('orders/:reference/advance')
  @HttpCode(200)
  advance(@Param('reference') reference: string, @Body() dto: ChangeDto) {
    return this.orders.advance(reference, dto);
  }

  @Post('orders/:reference/hold')
  @HttpCode(200)
  hold(@Param('reference') reference: string, @Body() dto: HoldDto) {
    return this.orders.hold(reference, dto);
  }

  @Post('orders/:reference/release')
  @HttpCode(200)
  release(@Param('reference') reference: string, @Body() dto: ChangeDto) {
    return this.orders.release(reference, dto);
  }
}
