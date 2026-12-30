import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Health, HEALTHS } from '../domain/deadlines';
import { ALL_STAGES, OrderStage } from '../domain/stages';

const Trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export class ListOrdersQuery {
  @IsOptional() @IsIn(ALL_STAGES) stage?: OrderStage;
  @IsOptional() @IsIn(HEALTHS) health?: Health;
}

export class ChangeDto {
  /** Who is making the change. */
  @Trim() @IsString() @IsNotEmpty({ message: 'Enter your name.' }) @MaxLength(80)
  actor!: string;

  /**
   * The stage the user was looking at. If the order has moved since, the change
   * is refused, so a double click or a stale tab can't move it twice.
   */
  @IsOptional() @IsIn(ALL_STAGES) expectedStage?: OrderStage;
}

export class HoldDto extends ChangeDto {
  @Trim() @IsString() @IsNotEmpty({ message: 'Enter a reason for the hold.' }) @MaxLength(500)
  reason!: string;
}
