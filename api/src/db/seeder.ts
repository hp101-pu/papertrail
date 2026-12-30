import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { readFileSync } from 'fs';
import { DataSource } from 'typeorm';
import { config } from '../config';
import { Order, OrderEvent } from './entities';

export const normaliseEmail = (email: string) => email.trim().toLowerCase();

/** Loads orders.json the first time the app starts with an empty database. */
@Injectable()
export class Seeder implements OnApplicationBootstrap {
  constructor(private readonly db: DataSource) {}

  async onApplicationBootstrap() {
    if ((await this.db.getRepository(Order).count()) > 0) return;

    const rows: Partial<Order>[] = JSON.parse(readFileSync(config.seedFile, 'utf8'));
    await this.db.transaction(async (tx) => {
      for (const row of rows) {
        const order = await tx.save(Order, { ...row, email: normaliseEmail(row.email!) } as Order);
        await tx.insert(OrderEvent, {
          orderId: order.id,
          action: 'IMPORTED',
          fromStage: null,
          toStage: order.stage,
          reason: null,
          actor: 'Spreadsheet import',
          businessDate: config.today,
          recordedAt: new Date().toISOString(),
        });
      }
    });
    Logger.log(`Loaded ${rows.length} sample orders`, 'Seeder');
  }
}
