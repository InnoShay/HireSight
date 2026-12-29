# Diagram checklist

E = essential, S = supporting, private = built only in the internal edition (from the private overlay). Skips give the reason.

| Diagram | Mark | Plate / note |
|---|---|---|
| One-page overview | E | `overview` |
| People and use cases | E | `context` |
| User journey with friction | E | `journey` |
| Information architecture, screens, navigation, wireframes | E | `screens` |
| Feature map with status | E | `status` |
| Requirement-to-component traceability | S | `claims` (README claims to components; there is no requirements document) |
| Loading, empty, error, offline states | E | `states-ui` (no offline handling exists: drawn as a gap) |
| System landscape | skip | One system |
| C4 context | E | `context` |
| C4 containers | E | `containers` |
| HLD with request and data paths | E | `heartbeat` |
| Deployment | E | `delivery` |
| C4 components | E | `components-web`, `components-server` |
| Layering rules | skip | No layering is defined or enforced |
| Domain model | E | `domain` |
| Class or type diagrams | skip | No classes; record shapes are in `data` |
| Business rules and algorithms | E | `scoring` |
| State machines | E | `states-run` (resume file, ranking run) |
| Client state and caching | S | `client-state` |
| Dependencies | S | `dependencies` |
| Sequence diagrams, core flows | E | `flow-signin`, `flow-upload`, `heartbeat`, `flow-explain`, `flow-optimize`, `flow-delete`, `flow-history`, `flow-contact` |
| Token refresh | skip | Handled inside the Firebase SDK; nothing in this code |
| Payment | skip | No payments |
| Swimlanes | S | `journey` |
| Jobs, queues, events | skip | None exist; noted on `containers` |
| Notifications | E | `flow-explain` |
| Errors, retries, timeouts, idempotency, concurrency | E | `failure` |
| ER with keys and cardinality | E | `data` |
| Data flow 0 and 1 with trust boundaries | E | `context`, `dataflow` (trust analysis: private) |
| Lifecycle, retention, deletion | E | `lifecycle` (retention analysis: private) |
| Classification and privacy | private | |
| Storage and files | S | `data` |
| Search, caching | skip | No search; caching only as noted in `client-state` |
| Migrations, seeds, import, export | S | `lifecycle` (export only) |
| API surface, endpoints, schemas | E | `api` |
| Integrations, sent, received, on failure | E | `integrations` |
| Realtime and webhooks | skip | None |
| Authentication | E | `flow-signin` |
| Role-by-action matrix | private | One role |
| STRIDE threat model | private | |
| Secrets and keys | private | |
| Abuse, rate limits, moderation | private | |
| Environments, network | S | `delivery` |
| CI/CD, rollback, release | E | `delivery` (gaps drawn) |
| Observability and alerts | S | `operations` (console logs only) |
| Incidents, backup, restore, disaster recovery | S | `operations` (none in repository) |
| Scaling, bottlenecks, single points of failure, cost drivers | E | `operations` |
| Tests and coverage | E | `quality` |
| Performance and availability targets | skip | None are defined; unmeasured claims are on `claims` |
| Accessibility, localisation | S | `quality` |
| Design system | S | `quality` (product tokens in `globals.css`) |
| Repo map, contribution | E | `repo` |
| Roadmap | skip | Only a hackathon document's wish list; placeholders are on `status` |
| Key decisions and why | S | `decisions` (inferred, labelled so) |
| AI calls and guardrails | E | `scoring`, `integrations` |
| Retrieval, agent loop, evaluation, ML pipeline | skip | None exist |
| Analytics events, billing, flags, offline sync, hardware, tenancy | skip | None exist; per-account history is on `data` |
| Admin tools | S | `screens` |

## Set pieces and tools
| Item | Mark | Plate / note |
|---|---|---|
| Heartbeat, dive, exploded view | E | `heartbeat`, `exploded` |
| Ride the request, assembly | S | Tools sheet |
| Pull the plug | E | `plug` |
| Two product-specific set pieces | E | `one-resume`, `order` |
| Trust lens | S | Sign-in screens and outside parties. Findings stay out of the public edition |
| Rules, results behaviour, things that do not exist | E | `rules`, `results`, `behaviour`, `absent` |
| Living plates | E | Flows play on the graph and sequence plates that show one; the domain structure and tables stay still |
| One infinite canvas with semantic zoom for every plate | E | `canvas`: all plates in named districts round the map; districts and names, then titles and shapes, then detail, then source files |
| Optional sound | skip | Not built |
| Time-lapse | skip | History does not show the architecture growing |
