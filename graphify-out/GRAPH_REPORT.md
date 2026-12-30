# Graph Report - INFUTECH  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 2423 nodes · 5346 edges · 152 communities (87 shown, 65 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 324 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cc96cc4b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- infu_pole.ino
- Nurse.tsx
- instant
- AppProperties
- BedDrawer.tsx
- WardService
- app_state.dart
- steps
- api.dart
- steps
- WebSocketConfig.java
- sim.py
- with
- dependencies
- react
- store.ts
- server.ts
- numpy
- environment
- PatientController
- Views
- models.dart
- Patient
- App.tsx
- Infusion
- json
- golden.py
- java.util.List
- MeController
- codemap.yml
- web/package.json
- InfusionController
- Layout.tsx
- Ads1232
- JwtService
- Nurse
- status_card.dart
- Channel
- WardServiceTest
- Type
- post
- app_state_test.dart
- home_screen.dart
- PrescriptionTest
- Charts.tsx
- V1__init.sql
- .onEvent
- org.springframework.security.core.Authentication
- index.mjs
- login_screen.dart
- .of
- colors.dart
- call_nurse_button.dart
- AuthController
- compilerOptions
- notify.dart
- api_test.dart
- main.dart
- Pole
- DatabaseUrlEnvironment.java
- live.test.mjs
- google_auth.dart
- TelemetryTimeTest
- dashboard-app/package.json
- keepalive.yml
- .prescribe
- flow.py
- GoogleTokenVerifier
- PatientLive.tsx
- GoogleButton.tsx
- .raise
- ward.mjs
- infu
- iso
- generate-icons.mjs
- account_sheet.dart
- infusion_pouch.dart
- record.cjs
- ExampleInstrumentedTest.java
- DeviceTokenRepo
- SocialAccount
- PatientLogin
- demoApi
- org.junit.jupiter.api.Test
- ApiExceptionHandler.java
- spring
- StatelessWidget
- GoogleTokenVerifierTest.java
- main
- make_icons.py
- mqtt
- estimator.ts
- web/vercel.json
- core/colors.dart
- .alert
- application.yml
- alerts
- datasource
- scripts
- Status
- bedView
- web_button_web.dart
- jpa
- analysis_options.yaml
- Status
- device

## God Nodes (most connected - your core abstractions)
1. `WardService` - 50 edges
2. `AppProperties` - 46 edges
3. `PatientRepo` - 39 edges
4. `AlertService` - 38 edges
5. `PoleRepo` - 36 edges
6. `react` - 34 edges
7. `InfusionService` - 32 edges
8. `MqttGateway` - 31 edges
9. `AlertRepo` - 30 edges
10. `NurseRepo` - 30 edges

## Surprising Connections (you probably didn't know these)
- `Pole` --uses--> `Channel`  [INFERRED]
  simulator/sim.py → ml/infu/core.py
- `Pole` --uses--> `PoleGuard`  [INFERRED]
  simulator/sim.py → ml/infu/core.py
- `Alert` --inherits--> `AlertView`  [EXTRACTED]
  web/src/demo/server.ts → web/src/types.ts
- `empty_before_removal()` --uses--> `Channel`  [INFERRED]
  ml/experiments/bag_boundary.py → ml/infu/core.py
- `run()` --uses--> `Channel`  [INFERRED]
  ml/experiments/persistence.py → ml/infu/core.py

## Import Cycles
- None detected.

## Communities (152 total, 65 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (61): batteryPct(), buzzerWrite(), CmdMsg, buf, fleet, EvtMsg, buf, flushEvents() (+53 more)

### Community 1 - "Nurse.tsx"
Cohesion: 0.07
Nodes (47): Connect(), Bag(), fluid, Pouch(), ticks, App(), Mobile(), Action (+39 more)

### Community 2 - "instant"
Cohesion: 0.05
Nodes (8): JwtService, SecurityConfig, TopicAccess, WebSocketConfig, ChannelInterceptor, ChannelInterceptor, ProtocolAccessTest, Registration

### Community 3 - "AppProperties"
Cohesion: 0.13
Nodes (23): Alerts, AlertRepo, BedRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo (+15 more)

### Community 5 - "WardService"
Cohesion: 0.07
Nodes (11): SocialAccount, Provider, GOOGLE, SocialAccountRepo, ApiExceptionHandler, GoogleLogin, NurseLogin, PatientLogin (+3 more)

### Community 6 - "app_state.dart"
Cohesion: 0.09
Nodes (8): AlertController, AssignReq, SnoozeReq, PasswordChange, AlertView, InfusionView, PatientView, RecordView

### Community 7 - "steps"
Cohesion: 0.04
Nodes (38): api, _apply, awaitingNurse, banner, _callId, _calling, callNurse, cancelPendingGoogle (+30 more)

### Community 8 - "api.dart"
Cohesion: 0.12
Nodes (34): lucide-react, now, read(), subs, subscribe(), useNow(), AI_LABEL, AiLine() (+26 more)

### Community 9 - "steps"
Cohesion: 0.04
Nodes (44): defaults, env, runs-on, steps, concurrency, cancel-in-progress, group, run (+36 more)

### Community 10 - "WebSocketConfig.java"
Cohesion: 0.08
Nodes (27): react-router-dom, DEMO, App(), connectLive(), current(), down(), poll(), recheck() (+19 more)

### Community 11 - "sim.py"
Cohesion: 0.09
Nodes (34): react, api(), ApiError, del(), post(), BY_KEY, DemoPanel(), KEYS (+26 more)

### Community 12 - "with"
Cohesion: 0.07
Nodes (5): Alert, Status, ACKED, OPEN, RESOLVED

### Community 13 - "dependencies"
Cohesion: 0.05
Nodes (38): _authenticate, _base, body, callNurse, _checkCurrent, code, _current, _defaultBase (+30 more)

### Community 14 - "react"
Cohesion: 0.07
Nodes (5): Mqtt, EmbeddedBroker, MqttGateway, DeviceCommandQueue, DeviceController

### Community 15 - "store.ts"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 16 - "server.ts"
Cohesion: 0.10
Nodes (31): BedCard(), StatusLine(), InfusionPanel(), act(), AlertChart, ChartRegion, InfusionCharts, hhmmss() (+23 more)

### Community 17 - "numpy"
Cohesion: 0.10
Nodes (7): Bed, Patient, Room, RoomRepo, NoteReq, RateReq, UpdateReq

### Community 18 - "environment"
Cohesion: 0.11
Nodes (3): AppProperties, Device, Push

### Community 19 - "PatientController"
Cohesion: 0.06
Nodes (34): defaults, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, run (+26 more)

### Community 20 - "Views"
Cohesion: 0.06
Nodes (33): dependencies, flutter, flutter_local_notifications, flutter_localizations, flutter_secure_storage, google_sign_in, google_sign_in_web, http (+25 more)

### Community 21 - "models.dart"
Cohesion: 0.06
Nodes (31): Alert, alerts, Anomaly, Bed, beds, Ctx, DEMO_KINDS, demoControl (+23 more)

### Community 22 - "Patient"
Cohesion: 0.06
Nodes (31): environment, image, volumes, CORS_ORIGINS, DB_PASSWORD, DB_URL, GOOGLE_CLIENT_ID, JWT_SECRET (+23 more)

### Community 23 - "App.tsx"
Cohesion: 0.07
Nodes (22): active, checkingFlow, color, createdAt, deviceOnline, dripSet, estimateAt, etaAt (+14 more)

### Community 24 - "Infusion"
Cohesion: 0.15
Nodes (12): empty_before_removal(), main(), cases(), build(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec (+4 more)

### Community 25 - "json"
Cohesion: 0.17
Nodes (15): run(), confusion(), dequantize(), ece(), fast_forward(), fit_temperature(), forward(), im2col() (+7 more)

### Community 26 - "golden.py"
Cohesion: 0.17
Nodes (19): qrcode, AdmitModal(), save(), AppQr(), Link, PatientQr(), PrescribeModal(), save() (+11 more)

### Community 27 - "java.util.List"
Cohesion: 0.11
Nodes (6): SessionAccount, Nurse, Role, HEAD, NURSE, CnnModel

### Community 28 - "MeController"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 29 - "codemap.yml"
Cohesion: 0.12
Nodes (23): tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react, @types/react-dom, typescript, vite (+15 more)

### Community 30 - "web/package.json"
Cohesion: 0.16
Nodes (19): BedDrawer(), Layout(), NAV, PcCard(), useEscape(), askNotify(), emit(), installed() (+11 more)

### Community 31 - "InfusionController"
Cohesion: 0.16
Nodes (4): Channel, Output, windows(), scenario_eval()

### Community 33 - "Ads1232"
Cohesion: 0.09
Nodes (16): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+8 more)

### Community 35 - "Nurse"
Cohesion: 0.15
Nodes (5): PoleController, BindReq, BuzzerReq, CreateReq, PoleView

### Community 36 - "status_card.dart"
Cohesion: 0.12
Nodes (16): Views, BedView, Color, EMPTY, GRAY, GREEN, ORANGE, RED (+8 more)

### Community 37 - "Channel"
Cohesion: 0.10
Nodes (12): build, largeText, lastReceived, onAccount, status, _amount, build, featured (+4 more)

### Community 39 - "Type"
Cohesion: 0.10
Nodes (20): Severity, EMERGENCY, INFO, WARNING, Type, BACKFLOW, BAG_CHANGED, BATTERY_LOW (+12 more)

### Community 40 - "post"
Cohesion: 0.10
Nodes (14): ApiException, AppState, _call, callNurse, linkedGoogleEmail, logout, logouts, main (+6 more)

### Community 41 - "app_state_test.dart"
Cohesion: 0.10
Nodes (13): Notice, build, _build, createState, dispose, _expanded, initState, _lifecycle (+5 more)

### Community 43 - "PrescriptionTest"
Cohesion: 0.16
Nodes (6): HttpTransport, inject(), log(), run(), on_connect(), start_control()

### Community 44 - "Charts.tsx"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 45 - "V1__init.sql"
Cohesion: 0.18
Nodes (9): load(), main(), _rle(), roughness(), runs(), segment(), kalman(), main() (+1 more)

### Community 47 - "org.springframework.security.core.Authentication"
Cohesion: 0.18
Nodes (14): allowedOrigins(), body(), createPairServer(), getSession(), handle(), setCookie(), dist, json() (+6 more)

### Community 48 - "index.mjs"
Cohesion: 0.11
Nodes (16): build, _busy, createState, dispose, domesticPhone, _editing, _err, _form (+8 more)

### Community 49 - "login_screen.dart"
Cohesion: 0.11
Nodes (4): bag, main, now, snapshot

### Community 51 - ".of"
Cohesion: 0.16
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 52 - "colors.dart"
Cohesion: 0.11
Nodes (16): AppColors, bg, critical, criticalSoft, line, navy, normal, normalSoft (+8 more)

### Community 53 - "call_nurse_button.dart"
Cohesion: 0.13
Nodes (13): HomeScreen, _HomeScreenState, _AccountSheet, _AccountSheetState, build, _busy, CallNurseButton, _CallNurseButtonState (+5 more)

### Community 54 - "AuthController"
Cohesion: 0.12
Nodes (8): @stomp/stompjs, fixture(), store, T0, overview, persistent, saved, user

### Community 56 - "notify.dart"
Cohesion: 0.11
Nodes (16): extends, include, compilerOptions, isolatedModules, jsx, lib, module, moduleResolution (+8 more)

### Community 57 - "api_test.dart"
Cohesion: 0.12
Nodes (12): check, clear, _id, init, instance, _key, Notify, _plugin (+4 more)

### Community 58 - "main.dart"
Cohesion: 0.12
Nodes (6): Api, login, main, reply, token, _FakeApi

### Community 59 - "Pole"
Cohesion: 0.12
Nodes (5): appState, build, main, build, label

### Community 61 - "live.test.mjs"
Cohesion: 0.18
Nodes (4): Google, Jwt, GoogleTokenVerifier, GoogleUser

### Community 63 - "TelemetryTimeTest"
Cohesion: 0.19
Nodes (14): loadDemo(), ago(), call(), DOT, endsAt(), friendly(), Note, PatientLive() (+6 more)

### Community 65 - "keepalive.yml"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 66 - ".prescribe"
Cohesion: 0.23
Nodes (9): click(), connect(), exercise(), local_only(), view(), locked(), read_code(), single_bed() (+1 more)

### Community 67 - "flow.py"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 68 - "GoogleTokenVerifier"
Cohesion: 0.12
Nodes (15): SERVER, jobs, ping, name, on, schedule, workflow_dispatch, permissions (+7 more)

### Community 69 - "PatientLive.tsx"
Cohesion: 0.20
Nodes (13): active(), bedOf(), dataNow(), demoApi(), need(), DemoError, escalateIn(), inf404() (+5 more)

### Community 70 - "GoogleButton.tsx"
Cohesion: 0.24
Nodes (12): actions, ApiError, createWard(), apply(), bind(), revoke(), snapshot(), tick() (+4 more)

### Community 71 - ".raise"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 72 - "ward.mjs"
Cohesion: 0.15
Nodes (4): mark, paths, rendered, white

### Community 73 - "infu"
Cohesion: 0.15
Nodes (9): build, _busy, _confirm, createState, _error, initState, _setNotifications, showAccountSheet (+1 more)

### Community 74 - "iso"
Cohesion: 0.15
Nodes (9): build, compact, level, liquidColor, onDark, paint, percent, _PouchPainter (+1 more)

### Community 76 - "account_sheet.dart"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 79 - "ExampleInstrumentedTest.java"
Cohesion: 0.17
Nodes (12): react-dom, recharts, zustand, dependencies, lucide-react@^0.460.0, qrcode@^1.5.4, react@^19.0.0, react-dom@^19.0.0 (+4 more)

### Community 80 - "DeviceTokenRepo"
Cohesion: 0.32
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 81 - "SocialAccount"
Cohesion: 0.26
Nodes (12): infColor(), infView(), iso(), loadEnv(), now(), pct(), poleOf(), poleView() (+4 more)

### Community 82 - "PatientLogin"
Cohesion: 0.22
Nodes (3): main(), pole_cases(), PoleGuard

### Community 85 - "org.junit.jupiter.api.Test"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 86 - "ApiExceptionHandler.java"
Cohesion: 0.29
Nodes (9): alertView(), bedView(), overview(), patientOnBed(), renotifyIn(), resolvePole(), rules(), startDemo() (+1 more)

### Community 87 - "spring"
Cohesion: 0.22
Nodes (8): MediPoleApp, GoogleBrandButton, GoogleButton, _Message, _NoticeRow, FriendlyHeader, InfusionPouch, StatusCard

### Community 88 - "StatelessWidget"
Cohesion: 0.28
Nodes (4): icon(), load_mark(), main(), save()

### Community 89 - "GoogleTokenVerifierTest.java"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 90 - "main"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 91 - "make_icons.py"
Cohesion: 0.25
Nodes (3): Brand, build, showAppInfo

### Community 92 - "mqtt"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 93 - "estimator.ts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 94 - "web/vercel.json"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 95 - "core/colors.dart"
Cohesion: 0.25
Nodes (8): scripts, build, dev, pair:build, pair:start, pair:test, preview, test

### Community 96 - ".alert"
Cohesion: 0.43
Nodes (3): arr(), cfloat(), main()

### Community 97 - "application.yml"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 99 - "datasource"
Cohesion: 0.40
Nodes (5): DT, Kf, kfInit(), kfStep(), median()

### Community 100 - "scripts"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 101 - "Status"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 102 - "bedView"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 103 - "web_button_web.dart"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **281 isolated node(s):** `buf`, `fleet`, `buf`, `ACKED`, `OPEN` (+276 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1025 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **65 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `AppProperties` to `BedDrawer.tsx`, `app_state.dart`, `with`, `react`, `JwtService`, `Nurse`, `.of`, `compilerOptions`, `TelemetrySample`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **What connects `buf`, `fleet`, `buf` to the rest of the system?**
  _281 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.052782558806655194 - nodes in this community are weakly interconnected._
- **Why does `Channel` connect `InfusionController` to `Infusion`, `json`, `.onEvent`, `google_auth.dart`, `PatientLogin`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `Nurse.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07330618289522399 - nodes in this community are weakly interconnected._
- **Why does `InfusionRepo` connect `AppProperties` to `BedDrawer.tsx`, `with`, `numpy`, `JwtService`, `home_screen.dart`, `widget_test.dart`, `.of`, `compilerOptions`, `generate-icons.mjs`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `instant` be split into smaller, more focused modules?**
  _Cohesion score 0.05257936507936508 - nodes in this community are weakly interconnected._