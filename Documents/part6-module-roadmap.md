# Part 6 — Module-Wise Development Roadmap

> Mentor note: a roadmap's job is to answer one question honestly for every module — "what do I need to know before I start typing, and how will I know I'm done?" Time estimates below assume you're learning the concept AND building it, not just building something you already know. They'll compress a lot once you're past Module 6 or so and the patterns start repeating.
>
> On YouTube links specifically: I'm giving you channel names and exact search terms rather than pasted video URLs — individual video links go dead or get re-uploaded, and channel + search term will always get you to current, relevant content. Search each term directly on YouTube.

---

## Module 1 — Project Setup & Tooling

**1. Concepts to Learn**
- Maven project structure and the `pom.xml` dependency model
- Spring Boot starters (`spring-boot-starter-web`, `-data-jpa`, `-validation`)
- Spring Boot auto-configuration — what "auto" actually means and how to override it
- IDE setup (IntelliJ recommended), running via `./mvnw spring-boot:run` vs your IDE's run button

**2. Time to Take**: 0.5–1 day (3–5 hrs), mostly environment setup friction, not concept difficulty.

**3. Detailed Explanation**
This module has almost no "logic," but it's where most beginners lose their first few hours to environment issues rather than code — wrong Java version on `PATH`, Maven wrapper permission issues, IDE not picking up the right SDK. The goal is a project that boots and returns Spring Boot's default page, with the empty package structure from Part 3 already in place, and nothing else. Resist the urge to write a "Hello World" controller with real logic yet — this module is purely "does the skeleton run."

**4. Effect / Real-World Use Case**
Every real engineering team spends day one exactly like this. A clean, correctly-versioned skeleton is what lets 5 engineers all build features in parallel without "works on my machine" problems later. Skipping rigor here is why some projects have a `README` that says "just run it, idk" and nobody can actually onboard.

**5. YouTube Resources**
- Search: `"Spring Boot project setup IntelliJ 2025"` — Amigoscode and Java Techie both have current setup walkthroughs
- Search: `"Spring Boot starters explained"` — Java Brains has a clear conceptual breakdown of what starters actually do

**6. Other Useful Resources**
- `start.spring.io` (Spring Initializr) — generate the base project with correct dependencies instead of hand-writing `pom.xml`
- SDKMAN (Linux/Mac) or the Windows equivalent for managing multiple Java versions cleanly

**7. Ideas for Fast & Secure Development**
- Commit the Maven Wrapper (`mvnw`, `mvnw.cmd`, `.mvn/`) to git from day one — this guarantees every teammate (and your future self) builds with the exact same Maven version, no "works on my machine."
- Add a `.gitignore` immediately (target/, .idea/, *.iml) before your first commit — committing build artifacts is a classic first-week mistake that bloats every future git operation.

---

## Module 2 — Database Design & Docker Environment

**1. Concepts to Learn**
- Docker fundamentals: images, containers, volumes, the difference between them
- Docker Compose: services, networks, healthchecks
- Spring Boot datasource configuration (`application.yml` profiles: `local`, `docker`)
- Running the DDL from Part 5 against a real Postgres+PostGIS instance
- JPA/Hibernate schema generation modes (`ddl-auto: validate` vs `update` vs `none`) and why production should never use `update`

**2. Time to Take**: 1 day (5–8 hrs).

**3. Detailed Explanation**
This is where the Part 5 schema stops being a document and becomes a running database. Bring up the `docker-compose.yml` we already created (Postgres+PostGIS, Redis, Adminer), confirm all three containers are healthy, then run the DDL against Postgres directly via Adminer's SQL console or `psql`. Once the schema exists, point your Spring Boot app's `application.yml` at it and set `ddl-auto: validate` — this makes Hibernate check your JPA entities against the actual schema and fail loudly if they don't match, which is exactly the safety net you want while you're still writing entities in the next few modules.

**4. Effect / Real-World Use Case**
This mirrors how real teams manage schema: SQL migrations (or a tool like Flyway/Liquibase, which we'll introduce once you're comfortable) are the source of truth, and Hibernate validates against them rather than silently auto-generating your schema in production — auto-generation in prod is how real companies have lost data via an unexpected `ddl-auto: create-drop` in the wrong environment.

**5. YouTube Resources**
- Search: `"Docker Compose Postgres tutorial"` — TechWorld with Nana has an excellent, current Docker fundamentals series
- Search: `"Spring Boot PostgreSQL Docker Compose"` — several current walkthroughs connect these two directly
- Search: `"Hibernate ddl-auto explained"` — for understanding why `validate` is the safe choice

**6. Other Useful Resources**
- Adminer (already in your compose file) or DBeaver (free, more powerful GUI) for visually inspecting tables
- Flyway or Liquibase — worth introducing formally once you have 2–3 modules of tables, so schema changes become versioned migrations instead of manual `ALTER TABLE` commands you might forget to apply everywhere

**7. Ideas for Fast & Secure Development**
- Never commit real database passwords, even for local dev — use a `.env` file (git-ignored) referenced by `docker-compose.yml`, so the habit is already correct before you ever touch a real production credential.
- Add Docker healthchecks (already in your compose file) and reference them with `depends_on: condition: service_healthy` once you add your Spring Boot app to the same compose file later — this prevents the classic "app started before the database was ready" race condition.

---

## Module 3 — Authentication: OTP + JWT + RBAC

**1. Concepts to Learn**
- OTP generation, hashing, and TTL-based expiry (Redis, per Part 4/12 reasoning)
- JWT structure (header/payload/signature), signing algorithms (HS256 vs RS256)
- Spring Security filter chain and where a custom JWT filter slots in
- Refresh token rotation and revocation
- Role-Based Access Control (RBAC) — the `role`/`permission`/`account_role`/`role_permission` tables from Part 4/5

**2. Time to Take**: 2–3 days (12–18 hrs) — this is the first genuinely hard module; budget real time.

**3. Detailed Explanation**
Build this in layers, in this order, and don't skip ahead: (1) OTP request/verify endpoints against Redis with SMS mocked initially (real Twilio integration can come after the flow works end-to-end), (2) JWT issuance on successful OTP verification, (3) a `JwtAuthenticationFilter` that validates the token on every subsequent request and populates Spring Security's context, (4) refresh token issuance and a `/refresh` endpoint, (5) role/permission checks via `@PreAuthorize` annotations on controller methods. Test each layer with Postman before moving to the next — debugging all five at once is how this module becomes miserable.

**4. Effect / Real-World Use Case**
This module is the front door to your entire platform — every other module assumes "we know who's calling and what they're allowed to do." It's also the single most attacked surface of any real app (account takeover, token theft), which is why OTP rate limiting and refresh token revocation aren't optional polish — they're the actual security boundary.

**5. YouTube Resources**
- Search: `"Spring Security JWT tutorial 2025"` — Java Techie and Coding with Daniel both have thorough, current walkthroughs of the whole filter chain
- Search: `"Spring Boot refresh token rotation"` — for the harder refresh-token-specific piece
- Search: `"Spring Security role based access control @PreAuthorize"`

**6. Other Useful Resources**
- `jwt.io` — paste a token here while debugging to decode and visually inspect header/payload without writing code
- Postman (or Insomnia) with a saved "auth" collection — save yourself from manually re-pasting tokens for every test request

**7. Ideas for Fast & Secure Development**
- Store only a **hash** of the refresh token in `refresh_token.token_hash`, never the raw token — if your database is ever compromised, raw refresh tokens are direct account takeover; hashed ones are useless to an attacker.
- Rate-limit OTP requests per phone number AND per IP in Redis from day one, not as an afterthought — this is the exact SMS-bombing cost risk flagged back in Part 1.
- Keep JWT access token lifetime short (10–15 min) and lean on refresh tokens for the rest — a stolen access token then has a small blast radius.

---

## Module 4 — Customer & Address Module

**1. Concepts to Learn**
- Standard CRUD via Controller → Service → Repository (your first real end-to-end use of the Part 3 layering)
- DTO validation with Bean Validation (`@NotBlank`, `@Valid`)
- Storing and querying PostGIS geography columns from JPA (via Hibernate Spatial or native queries)

**2. Time to Take**: 1 day (5–7 hrs) — genuinely easier than Module 3, good pacing after the hard one.

**3. Detailed Explanation**
This is your first "boring CRUD" module, and that's intentional — after the intensity of auth, this is where the layering from Part 3 finally clicks into muscle memory. Build customer profile CRUD, then address CRUD (create, list, soft-delete per Part 5's `deleted_at` pattern), with the geo point stored correctly on creation. This is also where you'll first hit the JPA-vs-PostGIS integration question directly — Hibernate doesn't speak `GEOGRAPHY` natively out of the box, so you'll either add Hibernate Spatial or write the geo insert as a native query.

**4. Effect / Real-World Use Case**
Every booking downstream depends on an address with a correct geo point — get this wrong here (e.g. lat/lng swapped, which is an extremely common real bug) and every later distance calculation in Dispatch will be silently wrong in a way that's hard to trace back to its source.

**5. YouTube Resources**
- Search: `"Spring Boot CRUD REST API tutorial"` — Amigoscode's CRUD walkthroughs are a good template for this exact shape
- Search: `"Hibernate Spatial PostGIS Spring Boot"` — for the geo-specific integration piece

**6. Other Useful Resources**
- Postman environment variables for `{{baseUrl}}` and `{{accessToken}}` — start this habit now, it pays off for every module from here on

**7. Ideas for Fast & Secure Development**
- Write a small integration test for "lat/lng round-trips correctly through the database" the first time you get PostGIS storage working — this exact bug (swapped coordinates) is so common and so silent that a single automated check here saves debugging pain in Module 10.
- Never let a controller accept or return a raw `Address` entity — always map through a DTO, even for something this simple (this is the DTO discipline from Part 3, and it's easy to get lazy about on "simple" CRUD).

---

## Module 5 — Pro Profile, KYC & Availability

**1. Concepts to Learn**
- File upload handling in Spring Boot (KYC documents) — `MultipartFile`, storing to S3-compatible storage
- State machine basics for `kyc_status` (`PENDING → APPROVED/REJECTED`)
- Modeling recurring weekly schedules (the `availability` table)

**2. Time to Take**: 1–1.5 days (7–9 hrs).

**3. Detailed Explanation**
Mirror the Customer module's CRUD pattern for Pro profile, then add two Pro-specific pieces: KYC document upload (start with local disk storage to keep this module simpler, swap to S3 later — don't let infra be a blocker for learning the upload flow itself) and the `availability` table CRUD. The KYC approval action should be an Admin-only endpoint, which is your first real use of the RBAC work from Module 3 — a good forcing function to confirm that module actually works end-to-end.

**4. Effect / Real-World Use Case**
KYC is a trust & safety requirement, not a bureaucratic nice-to-have — a marketplace where anyone can show up at someone's door without identity verification is a liability and a safety risk, full stop. Availability data is what eventually feeds smarter matching (Phase 2+ — prioritizing Pros who are scheduled to be online right now).

**5. YouTube Resources**
- Search: `"Spring Boot file upload MultipartFile"` — Java Techie has a clear walkthrough of this exact pattern
- Search: `"Spring Boot AWS S3 upload tutorial"` for when you're ready to move off local disk storage

**6. Other Useful Resources**
- LocalStack (a local AWS emulator) — lets you develop against an S3-like API without needing real AWS credentials yet

**7. Ideas for Fast & Secure Development**
- Validate file type and size **before** accepting an upload (magic-byte check, not just extension) — a naive "trust the file extension" check is a real, exploitable vulnerability (uploading an executable disguised as a `.jpg`).
- Never serve uploaded KYC documents from a public URL — these are sensitive identity documents; access should go through an authenticated, authorized endpoint that streams the file, not a public S3 bucket link.

---

## Module 6 — Catalog Module (Task Category & Chore)

**1. Concepts to Learn**
- Simple parent-child CRUD (`task_category` → `chore`)
- Admin-only write endpoints vs public read endpoints on the same resource
- Soft delete query patterns (filtering `deleted_at IS NULL` consistently)

**2. Time to Take**: 0.5–1 day (3–5 hrs) — a deliberately light module, a breather before Booking.

**3. Detailed Explanation**
Build category CRUD (admin-only) and chore CRUD (admin-only for writes, public for reads — customers need to browse the catalog without being logged in as Admin). This is a good module to practice **query specifications** — as your catalog grows, you'll want filtering (`by category`, `search by name`) done cleanly rather than a pile of ad-hoc repository methods.

**4. Effect / Real-World Use Case**
The catalog is your literal product menu — pricing changes here are a business lever product/ops will pull constantly, so the write path needs to be safe (admin-only, audited) while the read path needs to be fast and always available (customers browsing this constantly during peak hours).

**5. YouTube Resources**
- Search: `"Spring Data JPA Specifications tutorial"` — for clean dynamic filtering as your catalog grows
- Search: `"Spring Boot admin only endpoints role based"`

**6. Other Useful Resources**
- Swagger UI (we formalize this in a later module, but you can add `springdoc-openapi` now) — makes manually testing catalog CRUD much faster than raw Postman for simple resources

**7. Ideas for Fast & Secure Development**
- Log every catalog write to `audit_log` (from Part 4/5) starting now, while it's a simple module — this is much easier to bolt on early than to retrofit later once catalog writes are happening from three different places.

---

## Module 7 — Booking Module: Cart, Scheduling, State Machine

**1. Concepts to Learn**
- Aggregate creation across multiple tables in one transaction (`booking` + `booking_item`)
- `@Transactional` boundaries — what should and shouldn't be in one transaction
- Formal state machines in code (valid transitions only, invalid ones rejected)
- Price snapshotting (Part 4/5's `price_snapshot` decision, now implemented for real)

**2. Time to Take**: 2 days (12–14 hrs) — the first module where getting the transaction boundary wrong causes real bugs, budget accordingly.

**3. Detailed Explanation**
This is the first module where a single API call needs to correctly create a `booking` row AND multiple `booking_item` rows, compute `total_amount` from snapshotted chore prices, and do so atomically — if any part fails, none of it should persist. Implement the booking status as an explicit state machine (a simple `enum` + a validation method that checks "is this transition allowed" is enough for MVP; a formal state machine library is unnecessary complexity at this stage). Build the transition rules directly from the status list in Part 5's DDL `CHECK` constraint.

**4. Effect / Real-World Use Case**
A booking created inconsistently (say, `total_amount` doesn't match the sum of its items because of a partial failure) is exactly the kind of bug that causes a customer to be charged the wrong amount — this module is where "get the transaction boundary right" stops being theoretical and starts being "this literally protects someone's money."

**5. YouTube Resources**
- Search: `"Spring Boot @Transactional explained"` — Java Brains has a strong conceptual video on what the annotation actually does and its common pitfalls
- Search: `"state machine design pattern Java"` for the general pattern, independent of Spring

**6. Other Useful Resources**
- Spring Statemachine (a real library) — worth knowing exists, probably overkill for Pronto's MVP, but good to mention in an interview as "I considered it and chose a simpler enum-based approach because X"

**7. Ideas for Fast & Secure Development**
- Write the transition-validation logic as a **pure function** (input: current status + attempted status, output: allowed/not allowed) that's unit tested in isolation, separate from the service method that calls it — this makes the state machine rules trivially testable without spinning up the whole booking creation flow.
- Recompute and re-validate `total_amount` server-side from `booking_item` prices — never trust a client-submitted total, even though you control the app for now; this habit will matter enormously once fraud is a real concern.

---

## Module 8 — Payment & Escrow Module

**1. Concepts to Learn**
- Payment gateway integration flow (order creation → client-side payment → webhook confirmation, from Part 2's sequence diagram)
- Webhook signature verification
- Idempotency keys for retried requests
- Mock gateway pattern (build against an interface so you can swap mock → Razorpay/Cashfree later without touching calling code)

**2. Time to Take**: 2 days (10–14 hrs).

**3. Detailed Explanation**
Start with a `PaymentGatewayClient` interface and a `MockPaymentGatewayClient` implementation that simulates order creation and lets you manually trigger a fake "webhook" via a test endpoint — this lets you build and test the entire booking-to-paid flow without a real gateway account or real money. Implement the webhook handler with strict idempotency (the same webhook payload, delivered twice, must not double-process) — this is non-negotiable, not a nice-to-have, per Part 1's business rules.

**4. Effect / Real-World Use Case**
This is Problem-Statement-#2 from Part 1 made real: a bug here isn't a UI glitch, it's a customer double-charged or a Pro underpaid. Building against an interface (mock now, real gateway later) is also exactly how real teams handle "we don't have gateway credentials yet but can't block the whole team on procurement."

**5. YouTube Resources**
- Search: `"Razorpay integration Spring Boot"` or `"Cashfree payment gateway Java"` — once you're ready for the real integration
- Search: `"webhook idempotency design pattern"` for the conceptual piece, gateway-agnostic

**6. Other Useful Resources**
- Razorpay/Cashfree sandbox/test-mode accounts — free to create, let you test the real integration without real money before going live

**7. Ideas for Fast & Secure Development**
- Always verify webhook signatures using the gateway's provided secret — an unverified webhook endpoint is an open door for anyone to fake a "payment captured" call and get free service.
- Store an idempotency key (can just be the webhook's own event ID) in a unique-constrained column and check-before-process — this single pattern prevents the entire "duplicate webhook" bug class outright.

---

## Module 9 — Redis & Geospatial Search Foundations

**1. Concepts to Learn**
- Redis data structures relevant here: strings (with TTL), geospatial commands (`GEOADD`, `GEOSEARCH`)
- Spring Data Redis or Lettuce/Jedis client basics
- PostGIS `ST_DWithin` as the fallback/verification query

**2. Time to Take**: 1.5 days (8–10 hrs) — mostly learning Redis itself if you haven't used it before.

**3. Detailed Explanation**
Before building the full Dispatch module (next), spend a module purely learning and proving out the two core mechanisms it depends on: keeping online Pros' live locations in Redis (`GEOADD pro:locations lng lat pro_id`, updated on every location ping) and querying "who's within 2km" (`GEOSEARCH`). Write small, standalone test endpoints that exercise just these Redis operations before wiring them into real dispatch logic — isolate the new tool before combining it with everything else.

**4. Effect / Real-World Use Case**
This is the concrete technical foundation of Problem-Statement-#1 from Part 1. Understanding Redis geospatial commands in isolation, with no dispatch business logic mixed in yet, makes the next module dramatically easier to debug when something inevitably goes wrong.

**5. YouTube Resources**
- Search: `"Redis geospatial commands tutorial"` — several clear, tool-agnostic explanations of `GEOADD`/`GEOSEARCH`
- Search: `"Spring Data Redis tutorial"` — for the Spring-specific client setup

**6. Other Useful Resources**
- `redis-cli` — practice the raw commands directly in the CLI before wrapping them in Spring code; understanding the raw command makes debugging the Java client dramatically easier
- RedisInsight (free GUI) — visually inspect what's actually stored, especially useful for confirming geo data looks right

**7. Ideas for Fast & Secure Development**
- Set a TTL on every Pro's Redis geo entry (e.g. expire after 60s without a location update) — this automatically "removes" a Pro from search results if their app stops sending updates (crashed, lost connection), without needing an explicit cleanup job.
- Don't trust Redis as your only copy of "is this Pro online" — always be able to reconstruct ground truth from Postgres (`pro.online_status`) if Redis data is ever lost, since Redis here is a cache/index, not the source of truth.

---

## Module 10 — Dispatch Module: Ping Loop & Matching

**1. Concepts to Learn**
- Spring WebFlux basics (non-blocking, reactive types `Mono`/`Flux`) — only for this service, per Part 2's reasoning
- Distributed locking with Redis (`SETNX` or a library like Redisson)
- Designing a retry/timeout loop that survives multiple service instances

**2. Time to Take**: 3 days (18–24 hrs) — the hardest module in the whole backend; don't compress this estimate.

**3. Detailed Explanation**
This module ties together Modules 8 and 9: on `booking.paid`, search Redis for nearby online Pros, acquire a distributed lock on the top candidate (preventing two dispatch instances from double-pinging), create a `dispatch_ping` row, send an FCM push, and start a timeout watcher. The hardest part conceptually is Part 4's insight made real: the 30-second timeout cannot live in a single JVM's memory — build it as a scheduled job that polls for `SENT` pings past their deadline, or (more advanced, worth knowing exists) a Redis key with a TTL and a keyspace-notification listener.

**4. Effect / Real-World Use Case**
This module, working correctly, is the entire "Pronto" promise from Part 1's business goals. This module, working incorrectly, is a customer waiting forever, or two Pros both being told they got the same job. There is no part of this backend where correctness matters more under concurrent load.

**5. YouTube Resources**
- Search: `"Spring WebFlux tutorial"` — Java Techie's reactive programming series is a solid, current starting point
- Search: `"Redis distributed lock Java"` or `"Redisson tutorial"` for the locking piece specifically
- Search: `"ride hailing dispatch system design"` — several system design channels cover this exact matching problem conceptually, even though they're not Spring-specific

**6. Other Useful Resources**
- Redisson client library — provides a proper distributed lock implementation (`RLock`) rather than hand-rolling `SETNX` logic yourself, which is easy to get subtly wrong

**7. Ideas for Fast & Secure Development**
- Build and test the timeout/retry logic with an artificially short timeout first (e.g. 3 seconds instead of 30) during development — waiting 30 real seconds for every manual test cycle will slow you down enormously.
- Write a script or test that spins up multiple concurrent "ping" attempts for the same Pro to deliberately try to break your locking — if you can't make it fail on purpose, you haven't tested the concurrency guarantee, only the happy path.

---

## Module 11 — Tracking Module: WebSocket Live Location & Geofencing

**1. Concepts to Learn**
- Spring WebSocket / STOMP messaging
- Publish-subscribe channels scoped per booking
- Geofence verification (distance check between Pro's current location and booking's address)

**2. Time to Take**: 2 days (10–14 hrs).

**3. Detailed Explanation**
Once matched, open a WebSocket topic scoped to the specific booking (e.g. `/topic/booking/{bookingId}/location`), have the Pro app POST location updates periodically, and republish them to that topic so the customer app (subscribed) sees live movement. On "Arrived" tap, calculate distance between the Pro's last known location and the booking's address geo point (PostGIS `ST_Distance` or a simple Haversine calculation) and reject the check-in if it's outside a reasonable radius.

**4. Effect / Real-World Use Case**
This is the "watch your Pro's dot move on the map" feature that's core to the trust experience of any modern delivery/service app — and the geofence check is a real, if basic, fraud control against a Pro falsely claiming arrival.

**5. YouTube Resources**
- Search: `"Spring Boot WebSocket STOMP tutorial"` — Java Techie and Amigoscode both cover this
- Search: `"Haversine formula distance calculation Java"` if you're not using PostGIS's built-in distance function

**6. Other Useful Resources**
- A simple WebSocket test client (Postman now supports WebSocket testing) for testing pub/sub without building the full RN screen first

**7. Ideas for Fast & Secure Development**
- Authenticate WebSocket connections too (not just REST endpoints) — an unauthenticated WebSocket topic is a real, easy-to-miss security hole where anyone could subscribe to any booking's live location.
- Keep the geofence radius configurable (not hardcoded), since the "reasonable" arrival distance will need tuning based on real-world GPS accuracy in dense urban buildings — you'll want to adjust this without a redeploy.

---

## Module 12 — Task Execution: Checklist & Photo Proof

**1. Concepts to Learn**
- Modeling and updating a sub-resource's state (`booking_item.checklist_done`) safely under concurrent access
- File/image upload again, this time customer-facing proof rather than KYC (different access rules)

**2. Time to Take**: 1 day (5–7 hrs) — mostly a rerun of patterns from earlier modules, applied to a new resource.

**3. Detailed Explanation**
Build endpoints for the Pro to toggle individual checklist items and mark the whole booking complete only once all items are done (this validation belongs in the service layer, not trusted from the client). Photo proof upload follows the same pattern as Module 5's KYC upload, but the access rule is different — customers and the assigned Pro should both be able to view it, unlike KYC documents which are Admin-only.

**4. Effect / Real-World Use Case**
This is the literal fulfillment of "what did I pay for" — the checklist tying back to `booking_item` (with its snapshotted price) is what makes disputes resolvable ("you paid for 3 chores, 3 are marked done, here's the photo").

**5. YouTube Resources**
- Search: `"Spring Boot REST API partial update PATCH"` — for the checklist-toggle-one-item pattern specifically

**6. Other Useful Resources**
- Reuse whatever storage approach (local disk or S3/LocalStack) you set up in Module 5 — no new infra needed here

**7. Ideas for Fast & Secure Development**
- Reject "mark booking complete" server-side if any `booking_item.checklist_done` is still false — don't rely on the Pro app's UI alone to enforce this, since a client-side-only check is trivially bypassable.

---

## Module 13 — Rating, Wallet & Payout Module

**1. Concepts to Learn**
- The ledger pattern in practice (`wallet_transaction` insert + `wallet.balance` update, done atomically)
- Commission calculation as a configurable rule, not a hardcoded percentage
- One-rating-per-booking enforcement (the `uq_rating_booking` constraint from Part 5, used for real)

**2. Time to Take**: 2 days (10–13 hrs).

**3. Detailed Explanation**
On `task.completed`, calculate the commission split, insert a `wallet_transaction` (type `CREDIT`), and update `wallet.balance` — both operations in one transaction, since these must never disagree (recall Part 4's normalization discussion). Build the rating endpoint next, enforcing the unique constraint at the service layer too (return a clear "already rated" error rather than letting the database constraint violation leak through as a raw 500 error).

**4. Effect / Real-World Use Case**
This module closes the loop on the "fast, reliable payouts" business goal from Part 1 — for a gig worker, this is the single most important part of the entire app, arguably more than the matching itself.

**5. YouTube Resources**
- Search: `"double entry ledger design pattern"` — conceptual, not Spring-specific, but directly explains why we keep `wallet_transaction` as the source of truth
- Search: `"Spring Boot @Transactional multiple repository calls"`

**6. Other Useful Resources**
- A simple reconciliation script (even a manual SQL query) that sums `wallet_transaction` per wallet and compares to `wallet.balance` — run this manually during development to catch drift early, before it's a production incident

**7. Ideas for Fast & Secure Development**
- Make the commission rule a configuration value (`application.yml` or a dedicated `commission_rule` table), never a hardcoded number in code — this is a business parameter that product/finance will want to change without a redeploy.
- Write the "wallet update" as a single method that always does both the ledger insert and balance update together — never expose a way to do one without the other, even internally.

---

## Module 14 — Notification Module: Push/SMS + Retry

**1. Concepts to Learn**
- Firebase Cloud Messaging (FCM) server-side integration
- Retry strategies for failed sends (exponential backoff)
- Dead-letter handling for notifications that repeatedly fail

**2. Time to Take**: 1.5 days (8–10 hrs).

**3. Detailed Explanation**
Centralize all push/SMS sending behind a single `NotificationService`, called by other services (or, more decoupled, triggered by Kafka events once you introduce Kafka properly — a reasonable simplification for MVP is direct method calls, upgrading to event-driven later). Implement retry with backoff for transient FCM failures, and log permanently-failed sends to the `notification` table with `status = FAILED` rather than silently dropping them.

**4. Effect / Real-World Use Case**
Nearly every module before this one (dispatch pings, booking confirmations, payout alerts) depends on notifications actually being delivered — a silent failure here doesn't look like a notification bug, it looks like "the customer says they never heard back," which is much harder to diagnose after the fact.

**5. YouTube Resources**
- Search: `"Firebase Cloud Messaging Spring Boot tutorial"` — several current walkthroughs of server-side FCM integration
- Search: `"retry pattern exponential backoff Java"`

**6. Other Useful Resources**
- Spring Retry (`spring-retry` library) — declarative `@Retryable` annotation instead of hand-rolling retry loops

**7. Ideas for Fast & Secure Development**
- Never put sensitive data (full addresses, payment details) in a push notification's visible body — assume notification payloads can be seen on a lock screen; keep them generic ("Your Pro has arrived") and let the app fetch full details once opened.

---

## Module 15 — Background Jobs & Schedulers

**1. Concepts to Learn**
- Spring's `@Scheduled` annotation and cron expressions
- Designing idempotent scheduled jobs (safe to run twice if triggered twice)
- The specific jobs Pronto needs: ping timeout sweep, OTP expiry cleanup, daily payout batch

**2. Time to Take**: 1 day (5–7 hrs) — mostly consolidating logic you've already partially built (the ping timeout concept from Module 10).

**3. Detailed Explanation**
Formalize the scheduled jobs that several earlier modules assumed would exist: a job that finds `dispatch_ping` rows past their 30-second deadline and triggers the next candidate (Module 10), one that cleans up expired OTP keys (mostly handled by Redis TTL automatically, but worth a periodic audit job), and a daily batch that processes any Pro payouts not already auto-released. Every job should be safe to run twice — if your server restarts mid-job and Spring re-triggers it, nothing should double-process.

**4. Effect / Real-World Use Case**
This is where "the system works" and "the system works reliably even when things go wrong" diverge — schedulers are your safety net for anything that could otherwise get silently stuck.

**5. YouTube Resources**
- Search: `"Spring Boot @Scheduled tutorial"` — straightforward, several good current options
- Search: `"idempotent job design pattern"`

**6. Other Useful Resources**
- Spring's `ShedLock` library — prevents the same scheduled job from running concurrently across multiple app instances (a real problem the moment you deploy more than one instance of a service)

**7. Ideas for Fast & Secure Development**
- Add ShedLock (or an equivalent Redis-based lock) to every scheduled job from the start, even while you're only running one instance locally — retrofitting this after a multi-instance production bug is much more painful than building it in now.

---

## Module 16 — Exception Handling, Validation, Testing & Logging

**1. Concepts to Learn**
- Global exception handling (`@ControllerAdvice`) consolidated across every module built so far
- JUnit 5 + Mockito for unit tests, MockMvc for controller integration tests
- SLF4J/Logback structured logging, correlation IDs across a request

**2. Time to Take**: 2–3 days (14–18 hrs) — this is a consolidation module, touching every prior module's code.

**3. Detailed Explanation**
This is the module where you go back through everything built so far and harden it: replace any ad-hoc `try/catch` blocks with proper custom exceptions caught by one global handler, write unit tests for your service-layer business logic (state machine validation, commission calculation, checklist completion rules), and write MockMvc tests for at least your critical controllers (booking creation, payment webhook). Add a correlation ID (a request-scoped unique value) to every log line so a single customer's request can be traced across every service it touched.

**4. Effect / Real-World Use Case**
This module is what turns "a project that works when I click through it" into "a project I could actually hand to a team and trust." It's also, honestly, the module most students skip — don't; it's exactly what interviewers probe hardest on, because it's what separates demo-quality code from production-quality code.

**5. YouTube Resources**
- Search: `"Spring Boot global exception handler tutorial"`
- Search: `"JUnit Mockito Spring Boot testing tutorial"` — Amigoscode and Java Techie both have thorough current series
- Search: `"MockMvc tutorial Spring Boot"`
- Search: `"correlation id logging Spring Boot"`

**6. Other Useful Resources**
- JaCoCo (test coverage tool) — not to chase 100% coverage, but to spot service methods with zero tests
- Logback's MDC (Mapped Diagnostic Context) for correlation IDs specifically

**7. Ideas for Fast & Secure Development**
- Never let a raw exception (with a stack trace) reach the client in a production profile — your global handler should map every exception to a clean, consistent error JSON, with stack traces only logged server-side.
- Prioritize tests for the modules where a bug costs real money or trust (Payment, Wallet, Dispatch's locking) over 100% coverage everywhere — testing effort should follow risk, not just be evenly spread.

---

## Module 17 — API Documentation, Docker Packaging & Deployment Prep

**1. Concepts to Learn**
- OpenAPI/Swagger annotation-based documentation (`springdoc-openapi`)
- Multi-stage Docker builds for a Spring Boot jar
- Environment-based configuration (`application-{profile}.yml`, environment variables for secrets)

**2. Time to Take**: 1.5 days (8–10 hrs).

**3. Detailed Explanation**
Add `springdoc-openapi` and annotate your controllers so Swagger UI auto-generates interactive API docs — this becomes your living API contract instead of a separate document that goes stale. Write a `Dockerfile` for the Spring Boot app itself (multi-stage: build with Maven in one stage, run the jar in a slim JRE image in the next) and add it to the same `docker-compose.yml` used since Module 2, so your entire backend + Postgres + Redis stack comes up with one `docker compose up`.

**4. Effect / Real-World Use Case**
This is the module that makes the project actually deployable and demoable to someone else — a working Swagger UI and a one-command Docker stack are exactly what you'd show in an interview or hand to a teammate to get them running in 5 minutes instead of an afternoon.

**5. YouTube Resources**
- Search: `"Springdoc OpenAPI Swagger tutorial"`
- Search: `"Dockerize Spring Boot application multi-stage build"`

**6. Other Useful Resources**
- `.env.example` (committed to git, without real secrets) documenting every environment variable the app needs — a small habit that makes onboarding painless

**7. Ideas for Fast & Secure Development**
- Never bake secrets (API keys, DB passwords) into a Docker image itself — pass them as environment variables at runtime, so the image itself remains safe to share or push to a registry.
- Use a slim/distroless base image for the final Docker stage — smaller image, smaller attack surface, faster deploys.

---

## Summary

17 modules, each mapping directly back to a concept or entity we already defined in Parts 1–5. The pacing deliberately alternates hard/concurrent modules (Auth, Dispatch, Payment, Wallet) with lighter CRUD modules (Customer, Catalog, Task Execution) so you're not burning out on hard concepts back-to-back. Total estimated time is roughly 25–30 focused working days if you're learning concepts as you go — closer to 15–18 if you're already comfortable with most of the Spring Boot fundamentals and mainly need the Pronto-specific design decisions.

## What to build today
Nothing yet — today's task is just to block out these 17 modules on your own calendar with realistic dates based on the time estimates, and confirm Module 1 and 2 (setup + database) are both fully done, since every module from here on assumes both exist and work.

When you're ready to actually start Module 1's real content (or any specific module), tell me which one and we'll go deep exactly the way Parts 1–5 did — concepts taught first, then we write the real code together.
