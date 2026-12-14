# Food backend integration contract

All modules in this directory are server-only by the import graph; do not import them in client components. They intentionally do not import the `server-only` package, so the same production handlers can run under Node + tsx tests. No DB connections, initialization, or provider requests happen on import.

## Entry points

- `app/api/foods/route.ts`: `GET(Request): Promise<Response>`.
- `app/api/foods/research/route.ts`: `POST(Request): Promise<Response>`, Node runtime, 60-second route budget.
- `food-runtime.ts`: `handleFoodRequest('GET'|'POST', Request)` is the production lazy singleton. `closeFoodRuntime()` closes/reset its connection for explicit lifecycle handling and disk-reopen tests. It is not an HTTP endpoint.
- `food-http.ts`: `createFoodHandlers({repository, env, transport?})` returns the **same GET/POST implementation used by production routes**. `transport?: (url:string, init:RequestInit)=>Promise<Response>` injects only the provider boundary for synthetic tests/browser harnesses; it does not bypass response validation, SQL persistence, quotas, Origin checks, or duplicate guards. There is no environment-variable endpoint override or test HTTP route.
- `food-repository.ts`: `openDatabase(env): Promise<Database>`; `new FoodRepository(db)`; `await repository.initialize(FoodRecord[])`; `find(query)`, `list(query,limit,offset)`, internal research claim/fail/complete. `Database` provides parameterized `query`, adapter-specific `transaction`, and `close`.
- `food-provider.ts`: `researchFood(query, env, transport?)` makes exactly one fixed-endpoint Responses request. Real search success requires a completed search call and permitted URLs in its actual `action.sources`; model self-reported URLs alone are insufficient.

GET accepts `q` (optional), `limit` (default 50; 1–1000), `offset` (default 0; 0–1,000,000). Response matches `FoodListResult`. POST accepts only `{"query":"food name"}` with UTF-8 body <=1024 bytes and normalized query <=80 Unicode codepoints. Response matches `FoodResearchResult`. Error codes: `invalid_request`400, `forbidden`403, `research_busy`409, `rate_limited`429, `configuration_required`503, `provider_failed`502; messages are fixed Korean strings. No raw errors, provider bodies, DSNs, IPs or keys are returned/logged.

## Runtime configuration

`data/food-catalog-policy.json` curates the initial catalog for Korean grocery shopping, including familiar imports. Retired seed IDs and their lookup keys are removed transactionally during initialization, including existing databases. Retirements apply only to `origin: seed`, preserving user-added web records. Explicitly renamed seed records receive curated name/alias metadata updates. Notes update only for IDs explicitly listed in the policy, retaining preparation conditions omitted from shorter labels. Classifications and evidence remain intact. Original names remain aliases; curated additional aliases preserve earlier display names and the egg synonym 계란.

`DATABASE_URL` selects external PostgreSQL (`pg` pool; one acquired client per transaction). Otherwise an explicit `FOOD_LOCAL_DB_PATH` selects persistent PGlite, **only outside Vercel**. There is no fallback DB, automatic in-memory mode, or Vercel filesystem database. Seed initialization imports `data/foods-seed.json` and the explicit curation policy and is idempotent. Existing classifications change only for seed IDs explicitly listed in `classificationOverrides`; user-added records are preserved. See `docs/korean-food-catalog.md` for the restoration of three ingredients to their original public-research classifications.

Paid research requires all of `OPENAI_API_KEY`, explicit `OPENAI_MODEL`, `FOOD_RESEARCH_RATE_SECRET` (>=32 characters), and deployed `APP_ORIGIN` (exact HTTPS origin, no trailing slash). Explicit local PGlite can omit `APP_ORIGIN` only for loopback same-origin requests. Invalid explicitly supplied Origin configuration fails closed. Missing provider settings still allow exact canonical/alias DB hits. No live provider credentials were used by the tests.

Optional `FOOD_RESEARCH_DAILY_LIMIT` defaults10 and `FOOD_RESEARCH_IP_HOURLY_LIMIT` defaults3; each accepts integers1–1000. Quotas are durable SQL counters updated atomically with the query claim, not refunded after provider failure. Only Vercel's edge-owned `x-vercel-forwarded-for` is trusted for IP bucketing on Vercel. Other hosts/missing headers share a restrictive HMAC-hashed unidentified bucket; arbitrary client `x-forwarded-for` cannot evade the limit. No raw IP is stored. Custom reverse-proxy IP trust is deliberately not implemented.

A query has one durable pending job, atomically claimed before any provider I/O and without holding a transaction during that I/O. Failed jobs have a120-second cooldown. **Unresolved pending jobs are never automatically reclaimed, even after120 seconds**: an operator must reconcile a process crash manually, avoiding a second potentially billed call. Completed results retain query-to-record matching in `fodmap_keys`. Canonical/alias conflicts abort the entire insert instead of overwriting seeds or merging variants. Rate bucket retention cleanup is an operator maintenance concern; no background job is installed.

Provider timeout35 seconds, response bound512KiB, JSON-schema structured output, `store:false`, no retries. Sources must be HTTPS on Monash, FODMAP Friendly, CUH NHS, Gloucestershire Hospitals NHS, or A Little Bit Yummy and exactly present in retrieved source metadata. Limited/conflicting evidence, unsupported primary attribution, absent serving, or unverified portion becomes `주의`/`limited`. This is source-backed triage, not laboratory or clinical validation; semantic correctness of model interpretation still requires human oversight.

The current user-facing catalog supports Korean. A newly researched record's canonical name must equal the normalized requested ingredient. Generated aliases neither authorize a name mismatch nor become persisted lookup keys; research records return an empty alias list. Curated aliases already present in the seed catalog remain searchable.

## Verification

```sh
node --import tsx --test tests/food-backend.test.mjs tests/food-provider.test.mjs tests/food-http.test.mjs tests/food-routes.test.mjs
npm run typecheck
```

The tests use **real disk-backed PGlite's PostgreSQL engine**, with a **strictly synthetic Responses transport**. `food-routes.test.mjs` calls the actual production Next route exports, verifies lazy initialization with 201 seed records, saves a synthetic response, closes the database, reopens it, and confirms a DB cache hit without another provider call. This is not a real OpenAI success or an external PostgreSQL wire-protocol deployment test. RED/GREEN receipts are in `evidence/food-search/backend-*.log`.

No external PostgreSQL server, production DSN, real model compatibility, paid search, or hosting configuration was exercised. Verify those separately after supplying intentional application credentials. Parent owns Next build/browser integration and shared contract/seed/configuration.
