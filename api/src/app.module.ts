import { ArgumentsHost, Catch, ExceptionFilter, Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Response } from 'express';
import { config } from './config';
import { Order, OrderEvent } from './db/entities';
import { Seeder } from './db/seeder';
import { RuleError } from './domain/stages';
import { OrdersController } from './orders/orders.controller';
import { OrdersService } from './orders/orders.service';
import { StatusController } from './status/status.controller';

/** Turns a broken business rule into HTTP 409, like Spring's @ControllerAdvice. */
@Catch(RuleError)
class RuleErrorFilter implements ExceptionFilter {
  catch(error: RuleError, host: ArgumentsHost) {
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(409)
      .json({ statusCode: 409, message: error.message, error: 'Conflict' });
  }
}

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: config.dbPath,
      entities: [Order, OrderEvent],
      synchronize: true, // creates tables from the entities; use migrations in production
    }),
  ],
  controllers: [OrdersController, StatusController],
  providers: [
    OrdersService,
    Seeder,
    { provide: APP_FILTER, useClass: RuleErrorFilter },
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, transform: true }) },
  ],
})
export class AppModule {}
