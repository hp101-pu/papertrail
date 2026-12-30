import { Body, Controller, HttpCode, NotFoundException, Post } from '@nestjs/common';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { DataSource } from 'typeorm';
import { config } from '../config';
import { Order } from '../db/entities';
import { normaliseEmail } from '../db/seeder';
import { customerView } from './customer-view';

class StatusDto {
  @IsString() @IsNotEmpty({ message: 'Enter your order reference.' }) @MaxLength(50)
  reference!: string;

  @IsString() @IsNotEmpty({ message: 'Enter your email address.' }) @MaxLength(254)
  email!: string;
}

@Controller('api/status')
export class StatusController {
  constructor(private readonly db: DataSource) {}

  /** POST, not GET, so the customer's email never ends up in URLs or server logs. */
  @Post()
  @HttpCode(200)
  async find(@Body() dto: StatusDto) {
    const order = await this.db.getRepository(Order).findOneBy({
      reference: dto.reference.trim().toUpperCase(),
      email: normaliseEmail(dto.email),
    });
    // Same answer whichever part is wrong, so nobody can test which references exist.
    if (!order) {
      throw new NotFoundException(
        "We couldn't find an order with that reference and email. Check both and try again.",
      );
    }
    return customerView(order, config.today);
  }
}
