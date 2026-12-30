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

* Start again with fresh data: stop the app, run `npm run reset`, then `npm run dev`.
* Change "today": edit `today` in `api/src/config.ts`.
* Try the customer page: `/track` with `PT-1001` and `asha.menon@example.com`.

## How it fits together

```
React pages -> controllers -> OrdersService -> domain rules -> TypeORM -> SQLite
```

* `api/src/domain` holds every business rule as plain functions, with no framework or database code.
* `api/src/orders/orders.service.ts` sends every stage change through one method, which checks the rule, updates the order and writes the history in one transaction.
* Late, at risk and due date are calculated on read, never stored, so they can't go stale.

## Choices I made where things were unclear

|Question|Choice|Why|
|-|-|-|
|Does a hold pause the clock?|No|The brief defines late as past due and not delivered, and the customer is still waiting. Pausing would also make PT-1009 look on track, though it has been on hold since 29 December with no reason.|
|Is an Issued order past its due date late?|Yes|The customer doesn't have it yet (PT-1010).|
|Received at a weekend?|Day 1 is Monday|It is the first working day after (PT-1006).|
|PT-1007 and PT-1008 look identical|Keep both, show a warning|It could be a double submission or two real orders. Deleting a real one costs far more than checking, so a person should decide.|
|PT-1009 is on hold with no reason|Import it, show "Hold reason missing"|Inventing a reason would be worse. New holds must have one.|
|PT-1003's email has capitals and a space|Trim and lowercase on import and lookup|Otherwise that customer can't find their order.|
|Customer needs it before our due date|Show a warning, keep "late" and "at risk" as defined|It affects today's picks instead.|
|`stageSince` when a hold ends|Today|It is when the order re-entered that stage.|
|Dates in history|Show the app's "today", and store the real time too|Otherwise history would disagree with the fixed date.|

**What customers don't see:** hold reasons, staff names, history, and late or at-risk labels. If an order is overdue, they get an apology instead of a date that has passed. A wrong email and a wrong reference give the same message, so nobody can test which references exist.

## Part 2: which 10 orders?

**How it picks.** Each order's deadline is our due date or the date the customer needs it, whichever is sooner. Orders the team can move themselves (Received, Documents checked, Issued) come first, soonest deadline first. Submitted and On hold orders are waiting on someone else, so they only fill leftover slots, as a "chase" list. Every pick shows its reason, so she can overrule it.

Late orders lead because those customers are already let down and the delay grows daily. Movable orders lead because her work there gets a certain result. It also catches PT-1011, which isn't late or at risk but is needed on 14 January.

**Where it picks badly.** On a busy day, 10 movable orders fill the list. A very late Submitted order that one phone call would fix never appears in the top 10.

**What I'd ask her first**

* Does chasing an authority actually speed things up?
* Do some orders take five minutes and others an hour?
* Is it worse to be one day late for ten people, or ten days late for one?
* How firm are the dates customers give?

## The tool that was new to me

**NestJS**, along with TypeScript. I know React, and I've built several Spring Boot projects, including a banking app and an elevator scheduler, but I hadn't built a backend in TypeScript before.

**Why NestJS:** the task asked for TypeScript, so Spring Boot wasn't an option. NestJS was the closest match to what I know, and it's one of the tools you work with.

**How I learned it:** I compared it with Spring Boot, with Claude explaining the parts I didn't know. Controllers, services and dependency injection work in much the same way, and TypeORM entities look like JPA ones, so the structure was fairly easy to follow.

**What confused me:** the names. I mixed up Node.js, NestJS and Next.js at first. Node.js runs the code, NestJS is the backend framework, and Next.js is a React framework that this project doesn't use.

## How I used AI

I directed the work and made the final calls. Claude proposed the design and wrote the code, the tests and most of this README.

**What changed along the way:** the plan used Prisma, but its engine couldn't be downloaded in the environment Claude was building in, so the project uses TypeORM.

**What I checked:** I installed the project on my own Windows laptop, ran all 27 tests and clicked through the app. Nothing looked wrong on the pages.

**What it got wrong:** my install showed a warning about the SQLite package. I took it back to Claude, which found that the newest npm (version 12) blocks that package's install step, so the app wouldn't have started and 8 tests failed. I added the fix to `package.json`.

## Unfinished, and what I'd do next

**What I'd add first: email alerts for late orders.** The team's main problem is noticing late orders too late, and today someone has to open the app to see them. I'd send one morning email listing orders that are newly lsate or at risk, not one email per order, so people keep reading it. A scheduled BullMQ job would suit this, because it can retry if sending fails.

**Known gaps**

* **No login.** Anyone who can reach the app can open the team pages and API. This must be fixed before real use.
* **Built for a small number of orders.** The list and today's picks load every order and work out due dates in memory. That's fine for hundreds. For many thousands I'd store the due date in an indexed column, filter in the database and add pages.
* **No rate limit** on the customer page, so someone could keep guessing.
* **Tables are created automatically** from the entities. Production needs migrations.
* **Writes run one at a time** in a single server process. With several servers I'd use PostgreSQL row locks.
* **No way to resolve a duplicate** or fill in a missing hold reason.
* **No automated tests for the pages.**

**Time spent:** about 4 hours spent

