# PaperTrail order tracker

A small app for an operations team to track document orders, spot late ones early, and let customers check their own order.

**Stack:** TypeScript, React (Vite), NestJS, TypeORM, SQLite, Jest

## Run it

Needs Node 20.19 or newer. There is no database to install.

```
npm install
npm test
npm run dev
```

Open http://localhost:5173. The sample data loads the first time the API starts. If the page loads before the API is ready, refresh it.

- Start again with fresh data: stop the app, run `npm run reset`, then `npm run dev`.
- Change "today": edit `today` in `api/src/config.ts`.
- Try the customer page: `/track` with `PT-1001` and `asha.menon@example.com`.

## How it fits together

```
React pages -> controllers -> OrdersService -> domain rules -> TypeORM -> SQLite
```

- `api/src/domain` holds every business rule as plain functions, with no framework or database code.
- `api/src/orders/orders.service.ts` sends every stage change through one method, which checks the rule, updates the order and writes the history in one transaction.
- Late, at risk and due date are calculated on read, never stored, so they can't go stale.

## Choices I made where things were unclear

| Question | Choice | Why |
|---|---|---|
| Does a hold pause the clock? | No | The brief defines late as past due and not delivered. Pausing would hide PT-1009, on hold since 29 December. |
| Is an Issued order past its due date late? | Yes | The customer doesn't have it yet (PT-1010). |
| Received at a weekend? | Day 1 is Monday | It is the first working day after (PT-1006). |
| PT-1007 and PT-1008 look identical | Keep both, show a warning | It could be two people's fingerprints. A person should decide. |
| PT-1009 is on hold with no reason | Import it, show "Hold reason missing" | Inventing a reason would be worse. New holds must have one. |
| PT-1003's email has capitals and a space | Trim and lowercase on import and lookup | Otherwise that customer can't find their order. |
| Customer needs it before our due date | Show a warning, keep "late" and "at risk" as defined | It affects today's picks instead. |
| `stageSince` when a hold ends | Today | It is when the order re-entered that stage. |
| Dates in history | Show the app's "today", and store the real time too | Otherwise history would disagree with the fixed date. |

**What customers don't see:** hold reasons, staff names, history, and late or at-risk labels. If an order is overdue, they get an apology instead of a date that has passed. A wrong email and a wrong reference give the same message, so nobody can test which references exist.

## Part 2: which 10 orders?

**How it picks.** Each order's deadline is our due date or the date the customer needs it, whichever is sooner. Orders the team can move themselves (Received, Documents checked, Issued) come first, soonest deadline first. Submitted and On hold orders are waiting on someone else, so they only fill leftover slots, as a "chase" list. Every pick shows its reason, so she can overrule it.

I chose this because an hour spent on an order she can't move helps nobody. It also catches PT-1011, which isn't late or at risk but is needed on 14 January.

**Where it picks badly.** On a busy day, 10 movable orders fill the list. A very late Submitted order that one phone call would fix never appears in the top 10.

**What I'd ask her first**

- Does chasing an authority actually speed things up?
- Do some orders take five minutes and others an hour?
- Is it worse to be one day late for ten people, or ten days late for one?
- How firm are the dates customers give?

## The tool that was new to me

<!-- TODO: write this yourself. Which tool, how you learned it, one thing that confused you. -->

## How I used AI

I used Claude to design and write the first version of the code, the tests and a draft of this README.

One thing that changed: the plan used Prisma, but its engine couldn't be downloaded in the environment Claude was building in, so the project uses TypeORM.

<!-- TODO: what you checked yourself, and anything you found wrong or changed. -->

## Unfinished, and what I'd do next

- **No login.** Anyone who can reach the app can open the team pages and API. This must be fixed before real use.
- **No rate limit** on the customer page, so someone could keep guessing.
- **Tables are created automatically** from the entities. Production needs migrations.
- **Writes run one at a time** in a single server process. With several servers I'd use PostgreSQL row locks.
- **No way to resolve a duplicate** or fill in a missing hold reason.
- **No automated tests for the pages.**

**Time spent:** <!-- TODO: your real hours -->
