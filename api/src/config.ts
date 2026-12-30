import { join } from 'path';

/**
 * App settings. This is the ONE place to change "today".
 *
 * The brief asks everyone to treat Monday 11 January 2027 as today so results
 * can be compared. Override without editing code:  APP_TODAY=2027-01-12 npm run dev
 */
export const config = {
  /** Business date as YYYY-MM-DD. Every late / at risk / ranking rule reads this. */
  today: process.env.APP_TODAY ?? '2027-01-11',

  /** An order is "at risk" when it is due today or within this many working days. */
  atRiskWindowDays: 2,

  /** How many orders the operations lead has time for in a day (Part 2). */
  dailyCapacity: 10,

  /** SQLite file. Tests set DB_PATH=:memory: so they never touch real data. */
  dbPath: process.env.DB_PATH ?? join(__dirname, '..', 'papertrail.db'),

  seedFile: join(__dirname, '..', 'data', 'orders.json'),

  port: Number(process.env.PORT ?? 3000),
};
