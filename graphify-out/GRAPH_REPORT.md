# Graph Report - INFUTECH  (2026-12-16)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1561 nodes · 3435 edges · 100 communities (65 shown, 35 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 206 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2dbd32c6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- infu_pole.ino
- org.springframework.transaction.annotation.Transactional
- server.ts
- WebSocketConfig.java
- WardService
- app_state.dart
- steps
- package.json
- api.dart
- AuthController
- store.ts
- .prescribe
- org.springframework.security.core.Authentication
- DeviceIngestService
- api.ts
- java.util.List
- codemap.yml
- PatientController
- WardPage.tsx
- AlertService
- models.dart
- dependencies
- Ads1232
- Channel
- dataset.py
- DemoSeeder
- InfusionController
- V1__init.sql
- PatientsPage.tsx
- Pole
- sim.py
- numpy
- Type
- AppProperties
- App.tsx
- BedDrawer.tsx
- Pole
- DatabaseUrlEnvironment.java
- PoleController
- google_auth.dart
- google_button.dart
- login_screen.dart
- DeviceTokenRepo
- Views
- compilerOptions
- colors.dart
- infu
- call_nurse_button.dart
- GoogleTokenVerifier
- record.cjs
- .overview
- notify.dart
- EmbeddedBroker.java
- persistence.py
- .verify
- train.py
- spring
- main.dart
- mqtt
- web/vercel.json
- home_screen.dart
- status_card.dart
- GoogleTokenVerifier.java
- TelemetrySample
- application.yml
- alerts
- datasource
- PolesPage.tsx
- friendly_header.dart
- core.py
- Status
- web_button_web.dart
- jpa
- analysis_options.yaml
- widget_test.dart
- Status
- device
- V3__serverless.sql
- scripts
- server/vercel.json

## God Nodes (most connected - your core abstractions)
1. `WardService` - 43 edges
2. `AppProperties` - 37 edges
3. `AlertService` - 35 edges
4. `InfusionService` - 32 edges
5. `MqttGateway` - 31 edges
6. `PoleRepo` - 31 edges
7. `PatientRepo` - 29 edges
8. `DeviceIngestService` - 27 edges
9. `AlertRepo` - 27 edges
10. `InfusionRepo` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Pole` --uses--> `Channel`  [INFERRED]
  simulator/sim.py → ml/infu/core.py
- `Alert` --inherits--> `AlertView`  [EXTRACTED]
  web/src/demo/server.ts → web/src/types.ts
- `sendEvent()` --references--> `infu_output_t`  [EXTRACTED]
  firmware/infu_pole/infu_pole.ino → firmware/lib/infu_core/infu_core.h
- `run()` --indirect_call--> `fast_forward()`  [INFERRED]
  ml/experiments/persistence.py → ml/infu/model.py
- `Patient` --references--> `Bed`  [EXTRACTED]
  server/src/main/java/com/infuretro/server/domain/Patient.java → server/src/main/java/com/infuretro/server/domain/Bed.java

## Import Cycles
- None detected.

## Communities (100 total, 35 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (46): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+38 more)

### Community 2 - "server.ts"
Cohesion: 0.08
Nodes (45): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+37 more)

### Community 3 - "WebSocketConfig.java"
Cohesion: 0.07
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 4 - "WardService"
Cohesion: 0.14
Nodes (15): MqttGateway, AlertRepo, BedRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo (+7 more)

### Community 5 - "app_state.dart"
Cohesion: 0.05
Nodes (31): api, _apply, AppState, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner (+23 more)

### Community 6 - "steps"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 7 - "package.json"
Cohesion: 0.07
Nodes (37): qrcode, react-dom, recharts, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode (+29 more)

### Community 8 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 9 - "AuthController"
Cohesion: 0.13
Nodes (9): SocialAccount, Provider, GOOGLE, SocialAccountRepo, AuthController, GoogleLogin, NurseLogin, PasswordChange (+1 more)

### Community 10 - "store.ts"
Cohesion: 0.11
Nodes (18): connectLive(), poll(), muteAll(), alarm(), beep(), AuthState, recount(), SEV (+10 more)

### Community 11 - ".prescribe"
Cohesion: 0.12
Nodes (3): InfusionRecord, PrescribeReq, ApiExceptionHandler

### Community 12 - "org.springframework.security.core.Authentication"
Cohesion: 0.12
Nodes (4): AlertController, AssignReq, SnoozeReq, TokenReq

### Community 14 - "DeviceIngestService"
Cohesion: 0.14
Nodes (3): CnnModel, DeviceIngestService, DeviceController

### Community 15 - "api.ts"
Cohesion: 0.15
Nodes (20): api(), ApiError, del(), DEMO, post(), act(), DemoChooser(), GoogleBrandButton() (+12 more)

### Community 16 - "java.util.List"
Cohesion: 0.14
Nodes (4): Bed, Room, RoomRepo, SampleRepo

### Community 17 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 18 - "PatientController"
Cohesion: 0.12
Nodes (5): Infusion, Patient, PatientController, AdmitReq, UpdateReq

### Community 19 - "WardPage.tsx"
Cohesion: 0.20
Nodes (18): lucide-react, AI_LABEL, AiLine(), AlertItem(), STYLE, Pattern(), Card(), CardTitle() (+10 more)

### Community 20 - "AlertService"
Cohesion: 0.15
Nodes (5): Alerts, Alert, AlertService, Ctx, Extra

### Community 21 - "models.dart"
Cohesion: 0.08
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 22 - "dependencies"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 23 - "Ads1232"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 24 - "Channel"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 25 - "dataset.py"
Cohesion: 0.21
Nodes (10): cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 26 - "DemoSeeder"
Cohesion: 0.14
Nodes (7): Nurse, Role, HEAD, NURSE, Ward, WardRepo, DemoSeeder

### Community 27 - "InfusionController"
Cohesion: 0.19
Nodes (6): InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 28 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 29 - "PatientsPage.tsx"
Cohesion: 0.26
Nodes (15): AdmitModal(), save(), AppQr(), BedDrawer(), PrescribeModal(), save(), PRESETS, Btn() (+7 more)

### Community 31 - "sim.py"
Cohesion: 0.16
Nodes (6): HttpTransport, inject(), log(), run(), on_connect(), start_control()

### Community 32 - "numpy"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 33 - "Type"
Cohesion: 0.11
Nodes (17): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+9 more)

### Community 34 - "AppProperties"
Cohesion: 0.19
Nodes (4): AppProperties, Device, Push, DeviceCommandQueue

### Community 35 - "App.tsx"
Cohesion: 0.23
Nodes (13): react, react-router-dom, App(), Layout(), NAV, disconnectLive(), AppDownload(), Info (+5 more)

### Community 36 - "BedDrawer.tsx"
Cohesion: 0.23
Nodes (15): BedCard(), InfusionPanel(), Probs(), Inf, clock(), COLOR, eta(), LABEL (+7 more)

### Community 39 - "PoleController"
Cohesion: 0.18
Nodes (4): PoleController, BindReq, BuzzerReq, CreateReq

### Community 40 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 41 - "google_button.dart"
Cohesion: 0.14
Nodes (9): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, FriendlyHeader, MedicationInfoCard (+1 more)

### Community 42 - "login_screen.dart"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 43 - "DeviceTokenRepo"
Cohesion: 0.25
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 44 - "Views"
Cohesion: 0.22
Nodes (14): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+6 more)

### Community 45 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 46 - "colors.dart"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 47 - "infu"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 48 - "call_nurse_button.dart"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 50 - "record.cjs"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 52 - "notify.dart"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 54 - "persistence.py"
Cohesion: 0.25
Nodes (3): arr(), cfloat(), main()

### Community 56 - "train.py"
Cohesion: 0.29
Nodes (4): build(), main(), report(), scenario_eval()

### Community 58 - "spring"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 59 - "main.dart"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 61 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 62 - "web/vercel.json"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 64 - "status_card.dart"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 67 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 68 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 69 - "datasource"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 70 - "PolesPage.tsx"
Cohesion: 0.39
Nodes (7): PolesPage(), bind(), create(), issue(), load(), Row, PoleView

### Community 71 - "friendly_header.dart"
Cohesion: 0.29
Nodes (4): build, live, onAccount, s

### Community 73 - "Status"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 75 - "jpa"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 76 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 78 - "Status"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 79 - "device"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 80 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

### Community 81 - "scripts"
Cohesion: 0.50
Nodes (4): scripts, build, dev, preview

## Knowledge Gaps
- **186 isolated node(s):** `buf`, `buf`, `GRAPHIFY_BACKEND`, `GRAPHIFY_QUERY_LOG_DISABLE`, `active` (+181 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 634 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **35 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `org.springframework.transaction.annotation.Transactional`, `PoleController`, `org.springframework.security.core.Authentication`, `.bedView`, `PatientController`, `.overview`, `DemoSeeder`, `InfusionController`, `Pole`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **What connects `buf`, `buf`, `GRAPHIFY_BACKEND` to the rest of the system?**
  _186 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05200341005967604 - nodes in this community are weakly interconnected._
- **Why does `Alert` connect `AlertService` to `org.springframework.transaction.annotation.Transactional`, `Type`, `WardService`, `org.springframework.security.core.Authentication`, `.bedView`, `Status`, `java.util.List`, `.overview`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `org.springframework.transaction.annotation.Transactional` be split into smaller, more focused modules?**
  _Cohesion score 0.09805194805194806 - nodes in this community are weakly interconnected._
- **Why does `InfusionRepo` connect `WardService` to `org.springframework.transaction.annotation.Transactional`, `.prescribe`, `.bedView`, `DeviceIngestService`, `java.util.List`, `PatientController`, `.overview`, `DemoSeeder`, `InfusionController`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07767722473604827 - nodes in this community are weakly interconnected._