# Part 5 — Database Design

> Mentor note: this is where the ER diagram becomes something a database will actually accept. The two things that separate a junior's schema from a senior's aren't the table names — they're **indexes** (the difference between a query that's fast at 100 rows and one that's fast at 10 million) and **constraints** (the difference between "this bug can't happen because the database won't allow it" and "this bug can't happen because I remembered to check for it in every single service method"). Constraints are cheaper than tests. Let the database do the work.

---

## 1. Conventions We'll Use Everywhere

| Convention | Choice | Why |
|---|---|---|
| Primary key | `id UUID DEFAULT gen_random_uuid()` | Established in Part 4 |
| Foreign key naming | `<table>_id` | Established in Part 4 |
| Money columns | `NUMERIC(10,2)`, never `FLOAT`/`DOUBLE` | Floating point cannot represent money exactly (0.1 + 0.2 ≠ 0.3 in binary floating point) — this is a real bug class, not a style preference |
| Timestamps | `TIMESTAMPTZ`, never bare `TIMESTAMP` | Always store with timezone awareness — Pronto will eventually run in multiple cities/timezones, and "was this booking at 3pm IST or 3pm UTC" is exactly the kind of bug that's invisible until it isn't |
| Geo columns | PostGIS `GEOGRAPHY(POINT, 4326)` | `4326` is the standard WGS84 SRID (what GPS coordinates actually use) — using plain lat/lng floats means you'd hand-roll the Haversine formula in application code for every distance query, slower and error-prone |
| Enums | Represented as `VARCHAR` with a `CHECK` constraint (not Postgres native `ENUM` type) | Postgres native enums are painful to alter later (adding a value requires special commands, can't run in a transaction easily pre-PG12) — a `CHECK` constraint gives the same safety with a normal `ALTER TABLE` to change it |
| Soft delete | `deleted_at TIMESTAMPTZ NULL` on tables where "delete" should be recoverable (e.g. `CHORE`, `ADDRESS`) | Hard deletes lose audit trail — recall Part 1's Auditability NFR |

---

## 2. Full DDL

This is the actual schema — run this against Postgres (with PostGIS extension enabled) once you migrate off H2 in Part 2's roadmap.

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ============ IDENTITY & ACCESS ============

CREATE TABLE auth_account (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number VARCHAR(15) NOT NULL,
  otp_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_auth_account_phone UNIQUE (phone_number)
);

CREATE TABLE role (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(30) NOT NULL,
  CONSTRAINT uq_role_name UNIQUE (name)
);

CREATE TABLE permission (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  CONSTRAINT uq_permission_name UNIQUE (name)
);

CREATE TABLE account_role (
  account_id UUID NOT NULL REFERENCES auth_account(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES role(id) ON DELETE CASCADE,
  PRIMARY KEY (account_id, role_id)
);

CREATE TABLE role_permission (
  role_id UUID NOT NULL REFERENCES role(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permission(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE refresh_token (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES auth_account(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_token_account ON refresh_token(account_id) WHERE revoked = FALSE;

-- ============ PROFILES ============

CREATE TABLE customer (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES auth_account(id) ON DELETE CASCADE,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150),
  CONSTRAINT uq_customer_account UNIQUE (account_id)
);

CREATE TABLE pro (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES auth_account(id) ON DELETE CASCADE,
  full_name VARCHAR(100) NOT NULL,
  kyc_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (kyc_status IN ('PENDING','APPROVED','REJECTED')),
  online_status VARCHAR(20) NOT NULL DEFAULT 'OFFLINE'
    CHECK (online_status IN ('ONLINE','OFFLINE','ON_JOB')),
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  current_location GEOGRAPHY(POINT, 4326),
  CONSTRAINT uq_pro_account UNIQUE (account_id)
);
CREATE INDEX idx_pro_location ON pro USING GIST (current_location);
CREATE INDEX idx_pro_online_status ON pro(online_status) WHERE online_status = 'ONLINE';

CREATE TABLE admin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES auth_account(id) ON DELETE CASCADE,
  department VARCHAR(50),
  CONSTRAINT uq_admin_account UNIQUE (account_id)
);

CREATE TABLE availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pro_id UUID NOT NULL REFERENCES pro(id) ON DELETE CASCADE,
  day_of_week VARCHAR(10) NOT NULL
    CHECK (day_of_week IN ('MON','TUE','WED','THU','FRI','SAT','SUN')),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  CONSTRAINT chk_availability_window CHECK (end_time > start_time)
);
CREATE INDEX idx_availability_pro ON availability(pro_id);

CREATE TABLE address (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer(id) ON DELETE CASCADE,
  label VARCHAR(50) NOT NULL,
  apartment_no VARCHAR(30),
  geo_point GEOGRAPHY(POINT, 4326) NOT NULL,
  deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_address_customer ON address(customer_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_address_geo ON address USING GIST (geo_point);

-- ============ CATALOG ============

CREATE TABLE task_category (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  CONSTRAINT uq_task_category_name UNIQUE (name)
);

CREATE TABLE chore (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES task_category(id),
  name VARCHAR(100) NOT NULL,
  base_price NUMERIC(10,2) NOT NULL CHECK (base_price >= 0),
  duration_minutes INT NOT NULL CHECK (duration_minutes > 0),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_chore_category ON chore(category_id) WHERE deleted_at IS NULL;

-- ============ BOOKING CORE ============

CREATE TABLE booking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer(id),
  address_id UUID NOT NULL REFERENCES address(id),
  assigned_pro_id UUID REFERENCES pro(id),
  type VARCHAR(20) NOT NULL CHECK (type IN ('PRONTO_NOW','SCHEDULED','RECURRING')),
  status VARCHAR(20) NOT NULL DEFAULT 'CART'
    CHECK (status IN ('CART','PENDING_PAYMENT','MATCHING','MATCHED',
                       'IN_PROGRESS','COMPLETED','CANCELLED','MATCH_FAILED','REFUNDED')),
  scheduled_at TIMESTAMPTZ,
  total_amount NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_booking_customer ON booking(customer_id);
CREATE INDEX idx_booking_pro ON booking(assigned_pro_id);
CREATE INDEX idx_booking_status ON booking(status);

CREATE TABLE booking_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES booking(id) ON DELETE CASCADE,
  chore_id UUID NOT NULL REFERENCES chore(id),
  price_snapshot NUMERIC(10,2) NOT NULL,
  checklist_done BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX idx_booking_item_booking ON booking_item(booking_id);

CREATE TABLE dispatch_ping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES booking(id) ON DELETE CASCADE,
  pro_id UUID NOT NULL REFERENCES pro(id),
  status VARCHAR(20) NOT NULL DEFAULT 'SENT'
    CHECK (status IN ('SENT','ACCEPTED','REJECTED','TIMED_OUT')),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ
);
CREATE INDEX idx_dispatch_ping_booking ON dispatch_ping(booking_id);
CREATE UNIQUE INDEX uq_dispatch_ping_active_pro
  ON dispatch_ping(pro_id) WHERE status = 'SENT';

-- ============ MONEY & TRUST ============

CREATE TABLE payment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES booking(id),
  gateway_order_id VARCHAR(100) NOT NULL,
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'HELD'
    CHECK (status IN ('HELD','RELEASED','REFUNDED','FAILED')),
  held_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  CONSTRAINT uq_payment_booking UNIQUE (booking_id),
  CONSTRAINT uq_payment_gateway_order UNIQUE (gateway_order_id)
);

CREATE TABLE wallet (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pro_id UUID NOT NULL REFERENCES pro(id),
  balance NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (balance >= 0),
  CONSTRAINT uq_wallet_pro UNIQUE (pro_id)
);

CREATE TABLE wallet_transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES wallet(id),
  booking_id UUID REFERENCES booking(id),
  type VARCHAR(20) NOT NULL CHECK (type IN ('CREDIT','DEBIT','PAYOUT')),
  amount NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_wallet_transaction_wallet ON wallet_transaction(wallet_id);

CREATE TABLE rating (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES booking(id),
  stars INT NOT NULL CHECK (stars BETWEEN 1 AND 5),
  tip_amount NUMERIC(10,2) DEFAULT 0.00 CHECK (tip_amount >= 0),
  comment VARCHAR(500),
  CONSTRAINT uq_rating_booking UNIQUE (booking_id)
);

CREATE TABLE task_photo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES booking(id) ON DELETE CASCADE,
  photo_url VARCHAR(500) NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_task_photo_booking ON task_photo(booking_id);

-- ============ CROSS-CUTTING ============

CREATE TABLE notification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES auth_account(id),
  type VARCHAR(30) NOT NULL,
  title VARCHAR(200) NOT NULL,
  body VARCHAR(1000),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','SENT','FAILED','READ')),
  sent_at TIMESTAMPTZ
);
CREATE INDEX idx_notification_account ON notification(account_id, status);

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_account_id UUID REFERENCES auth_account(id),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);
```

---

## 3. Deep Dive — The Tables That Matter Most

### `booking`
| Column | Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `customer_id` | UUID | FK, NOT NULL | Every booking must have a customer |
| `address_id` | UUID | FK, NOT NULL | Snapshotted at booking time in practice — if a customer edits an address after booking, the booking should keep pointing at the original geo point used for matching, which argues for eventually snapshotting lat/lng here too, not just referencing `address` (a Phase 2 refinement, flagged for you now) |
| `assigned_pro_id` | UUID | FK, **nullable** | Null until matched — see Part 4 |
| `status` | VARCHAR + CHECK | NOT NULL | State machine — full state diagram comes in Part 17 |
| `total_amount` | NUMERIC(10,2) | NOT NULL, `>= 0` | Computed as `SUM(booking_item.price_snapshot)` at creation time |

**Indexes**: `idx_booking_customer` (customer's booking history is a very common query — "show me my past bookings"), `idx_booking_pro` (Pro's job history), `idx_booking_status` (dispatch and admin dashboards constantly filter by status — e.g. "show all `MATCHING` bookings older than 2 minutes" is exactly the query your ping-timeout scheduler runs).

**Sample record**:
```
id: 8f14e...
customer_id: a1b2...
address_id: c3d4...
assigned_pro_id: NULL
type: PRONTO_NOW
status: MATCHING
scheduled_at: NULL
total_amount: 450.00
created_at: 2026-07-07 10:15:00+05:30
```

**Future improvements**: partition this table by `created_at` once booking volume is large (a very common real-world Postgres scaling technique — old bookings rarely need to be queried alongside new ones, so range-partitioning by month keeps indexes small and fast).

**Best practice demonstrated here**: the `status` `CHECK` constraint means an invalid status string **cannot be inserted**, full stop — not "our service layer validates it," but "the database physically refuses it." This is the constraints-over-tests principle from the top of this document.

### `dispatch_ping`
The most interesting index in the whole schema is this one:
```sql
CREATE UNIQUE INDEX uq_dispatch_ping_active_pro
  ON dispatch_ping(pro_id) WHERE status = 'SENT';
```
This is a **partial unique index** — it only enforces uniqueness among rows where `status = 'SENT'`. Read it as: *"a Pro can have at most one ping in flight at any moment, but can have unlimited historical pings once they're no longer `SENT`."* This directly enforces Business Rule #2 from Part 1 ("a Pro can only be pinged for one active job offer at a time") **at the database level** — if your dispatch service somehow has a race condition and tries to insert a second `SENT` ping for the same Pro, Postgres itself will reject the insert with a constraint violation, which your service layer then has to handle gracefully (not ignore — a caught constraint violation here is a legitimate signal that your Redis lock in Part 12 didn't work as expected, and worth logging loudly).

### `payment`
`CONSTRAINT uq_payment_booking UNIQUE (booking_id)` enforces the 1:1 cardinality we specified in Part 4 at the schema level — you cannot accidentally create two payment records for the same booking, even if a retried API call tries to. Combined with `uq_payment_gateway_order`, this pair of constraints is your first line of defense against duplicate payment processing (we'll build the full idempotency strategy in Part 14, but the schema is already doing half the work).

### `wallet` / `wallet_transaction`
Recall from Part 4: `wallet.balance` is a cached derived value, `wallet_transaction` is the real ledger. The `CHECK (balance >= 0)` constraint on `wallet` is a safety net — the database will refuse to let a Pro's balance go negative even if there's a bug in your payout calculation logic. This is exactly the kind of constraint that has saved real companies from real financial bugs reaching production data.

---

## 4. Indexing Strategy — General Principles (not just for this schema)

| Situation | Index type | Example here |
|---|---|---|
| Foreign key used in frequent lookups | Plain B-tree index | `idx_booking_customer` |
| Geospatial "nearby" queries | GiST index on a `GEOGRAPHY` column | `idx_pro_location`, `idx_address_geo` |
| Filtering on a status/enum column that's queried constantly | Plain index, sometimes partial | `idx_booking_status`, `idx_pro_online_status` (partial — only indexes `ONLINE` rows, since that's the only value the dispatch service actually searches for) |
| Enforcing a business rule that's really a uniqueness constraint in disguise | Partial unique index | `uq_dispatch_ping_active_pro` |
| Columns you'll almost never filter/sort by | No index | Don't index everything — every index slows down writes and takes disk space; index for your actual query patterns, not hypothetically |

**Mentor tip — a common junior mistake**: indexing every foreign key "just in case" without checking whether that column is ever actually used in a `WHERE` clause. An index is not free — every `INSERT`/`UPDATE` has to update every index on that table. Index for the queries you actually run (which you'll know precisely once we write the repository layer in later modules), not defensively.

---

## Summary

Full DDL is defined for all ~20 tables, using UUID PKs, `NUMERIC` for money, `TIMESTAMPTZ` for time, PostGIS `GEOGRAPHY` for location, and `CHECK` constraints instead of native Postgres enums. Three specific constraints do real business-rule enforcement at the database level: the partial unique index on `dispatch_ping` (one active ping per Pro), the unique constraint on `payment.booking_id` (one payment per booking), and the `CHECK (balance >= 0)` on `wallet` (no negative balances, ever). Indexing follows actual query patterns — foreign keys used in lookups, geospatial columns via GiST, status columns via plain or partial indexes — not blanket "index everything."

## Revision Notes
- `NUMERIC` for money, never `FLOAT` — know why cold for interviews
- `TIMESTAMPTZ` always, for multi-timezone safety
- `CHECK` constraints instead of native Postgres `ENUM` — easier to alter later
- Partial unique indexes can enforce business rules the database itself guarantees, not just the app layer
- Index for real query patterns, not defensively on every FK

## Interview Questions
1. Why is `NUMERIC(10,2)` used for money instead of `FLOAT` or `DOUBLE`?
2. Explain what a partial unique index is and why `uq_dispatch_ping_active_pro` uses one instead of a plain unique index.
3. Why does `payment` have two separate unique constraints (`booking_id` and `gateway_order_id`) instead of just one?
4. What's the tradeoff of using GiST indexes for geospatial columns — what do you gain and what's the cost?
5. Give an example (not from this schema) of a foreign key you would NOT index, and explain why.

## Practical Tasks
1. Run this DDL against a local Postgres instance with PostGIS enabled (or H2 for now, dropping the PostGIS-specific columns/indexes since H2 doesn't support them — note which lines you had to skip and why, that list is useful knowledge).
2. Try inserting a `booking` row with an invalid `status` value and confirm Postgres rejects it — this proves the constraint is actually doing its job, not just documented as intent.
3. Try inserting two `dispatch_ping` rows for the same Pro with `status = 'SENT'` and confirm the partial unique index blocks the second one.

## What to build today
Actually run this DDL (or the JPA-annotated entity version, if you'd rather generate the schema from code — we'll show both approaches when we write the `entity/` package in Module 2 of the roadmap, coming up in Part 6). Confirm your local database has every table, every constraint, and every index from this document before moving on — Part 6 assumes this schema exists and is correct.
