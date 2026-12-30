import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { config } from '../config';
import { EventAction, Order, OrderEvent } from '../db/entities';
import { dueDate, healthOf, SERVICES } from '../domain/deadlines';
import { rankOrders } from '../domain/priorities';
import { advance, putOnHold, StageState, takeOffHold } from '../domain/stages';
import { ChangeDto, HoldDto, ListOrdersQuery } from './dto';

@Injectable()
export class OrdersService {
  private lastWrite: Promise<unknown> = Promise.resolve();

  constructor(private readonly db: DataSource) {}

  async list(query: ListOrdersQuery = {}) {
    const orders = await this.db.getRepository(Order).find();
    return orders
      .map((o) => this.toView(o, orders))
      .filter((o) => !query.stage || o.stage === query.stage)
      .filter((o) => !query.health || o.health === query.health)
      // Soonest due first, with delivered orders at the bottom.
      .sort(
        (a, b) =>
          Number(a.stage === 'DELIVERED') - Number(b.stage === 'DELIVERED') ||
          a.dueOn.localeCompare(b.dueOn) ||
          a.reference.localeCompare(b.reference),
      );
  }

  async get(reference: string) {
    const orders = await this.db.getRepository(Order).find();
    const order = orders.find((o) => o.reference === reference);
    if (!order) throw new NotFoundException(`There is no order ${reference}.`);
    const history = await this.db
      .getRepository(OrderEvent)
      .find({ where: { orderId: order.id }, order: { id: 'DESC' } });
    return { ...this.toView(order, orders), history };
  }

  async priorities() {
    return rankOrders(await this.list(), config.today, config.dailyCapacity);
  }

  advance(reference: string, dto: ChangeDto) {
    return this.change(reference, dto, 'ADVANCED', advance);
  }

  hold(reference: string, dto: HoldDto) {
    return this.change(reference, dto, 'PUT_ON_HOLD', (o) => putOnHold(o, dto.reason));
  }

  release(reference: string, dto: ChangeDto) {
    return this.change(reference, dto, 'TAKEN_OFF_HOLD', takeOffHold);
  }

  /** Every stage change goes through here: check, update and record as one unit. */
  private async change(
    reference: string,
    dto: ChangeDto,
    action: EventAction,
    rule: (order: StageState) => StageState,
  ) {
    await this.oneAtATime(() =>
      this.db.transaction(async (tx) => {
        const order = await tx.findOneBy(Order, { reference });
        if (!order) throw new NotFoundException(`There is no order ${reference}.`);
        if (dto.expectedStage && dto.expectedStage !== order.stage) {
          throw new ConflictException('Someone has already changed this order. Reload to see it.');
        }

        const next = rule(order); // throws RuleError if the move isn't allowed

        await tx.update(Order, order.id, { ...next, stageSince: config.today });
        await tx.insert(OrderEvent, {
          orderId: order.id,
          action,
          fromStage: order.stage,
          toStage: next.stage,
          reason: next.holdReason,
          actor: dto.actor,
          businessDate: config.today,
          recordedAt: new Date().toISOString(),
        });
      }),
    );
    return this.get(reference);
  }

  /**
   * TypeORM shares a single SQLite connection, so two overlapping transactions
   * would mix. Running writes one after another keeps each one separate.
   * With PostgreSQL this would be a row lock (SELECT ... FOR UPDATE) instead.
   */
  private oneAtATime<T>(write: () => Promise<T>): Promise<T> {
    const result = this.lastWrite.then(write);
    this.lastWrite = result.catch(() => undefined);
    return result;
  }

  /** Adds everything we calculate rather than store. */
  private toView(order: Order, all: Order[]) {
    const dueOn = dueDate(order.service, order.receivedOn);
    const open = order.stage !== 'DELIVERED';
    const twin = all.find(
      (o) =>
        o.id !== order.id &&
        o.stage !== 'DELIVERED' &&
        o.email === order.email &&
        o.service === order.service &&
        o.receivedOn === order.receivedOn,
    );
    const warnings: string[] = [];
    if (open && twin) warnings.push(`Possible duplicate of ${twin.reference}`);
    if (order.stage === 'ON_HOLD' && !order.holdReason) warnings.push('Hold reason missing');
    if (open && order.neededBy && order.neededBy < dueOn) {
      warnings.push('Customer needs it before our due date');
    }
    return {
      ...order,
      serviceLabel: SERVICES[order.service].label,
      dueOn,
      health: healthOf(order.stage, dueOn, config.today, config.atRiskWindowDays),
      warnings,
    };
  }
}
