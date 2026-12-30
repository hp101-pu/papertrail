import { Column, Entity, Index, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Service } from '../domain/deadlines';
import { OrderStage, Stage } from '../domain/stages';

// These work like JPA @Entity classes. Dates are stored as "YYYY-MM-DD" text
// because they are calendar dates, so a time zone can never shift them.

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ type: 'text', unique: true }) reference!: string;
  @Column({ type: 'text' }) customerName!: string;
  /** Trimmed and lowercased on import. */
  @Column({ type: 'text' }) email!: string;
  @Column({ type: 'text' }) service!: Service;
  @Column({ type: 'text' }) receivedOn!: string;
  @Column({ type: 'text' }) stage!: OrderStage;
  @Column({ type: 'text' }) stageSince!: string;
  @Column({ type: 'text', nullable: true }) neededBy!: string | null;
  /** The stage an on-hold order returns to. */
  @Column({ type: 'text', nullable: true }) heldFrom!: Stage | null;
  @Column({ type: 'text', nullable: true }) holdReason!: string | null;
  @OneToMany(() => OrderEvent, (e) => e.order) events!: OrderEvent[];
}

export type EventAction = 'IMPORTED' | 'ADVANCED' | 'PUT_ON_HOLD' | 'TAKEN_OFF_HOLD';

/** One row per change, written in the same transaction as the change. */
@Entity('order_events')
export class OrderEvent {
  @PrimaryGeneratedColumn() id!: number;
  @Index() @Column({ type: 'integer' }) orderId!: number;
  @ManyToOne(() => Order, (o) => o.events, { nullable: false }) order!: Order;
  @Column({ type: 'text' }) action!: EventAction;
  @Column({ type: 'text', nullable: true }) fromStage!: OrderStage | null;
  @Column({ type: 'text' }) toStage!: OrderStage;
  @Column({ type: 'text', nullable: true }) reason!: string | null;
  @Column({ type: 'text' }) actor!: string;
  /** The app's "today", which the brief fixes at 11 January 2027. */
  @Column({ type: 'text' }) businessDate!: string;
  /** The real clock time, as an ISO string. */
  @Column({ type: 'text' }) recordedAt!: string;
}
