# Graph Report - INFUTECH  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1770 nodes · 3803 edges · 131 communities (68 shown, 63 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 228 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `925799c8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- infu_pole.ino
- AuthController
- server.ts
- AppProperties
- WardService
- WebSocketConfig.java
- org.springframework.transaction.annotation.Transactional
- steps
- steps
- app_state.dart
- api.dart
- java.util.List
- MqttGateway
- App.tsx
- web/package.json
- Channel
- store.ts
- numpy
- codemap.yml
- models.dart
- dependencies
- PatientsPage.tsx
- Ads1232
- golden.py
- Type
- InfusionController
- V1__init.sql
- BedDrawer.tsx
- sim.py
- InfusionService
- Patient
- DemoSeeder
- PatientController
- WardPage.tsx
- google_auth.dart
- dashboard-app/package.json
- DatabaseUrlEnvironment.java
- .of
- MeController.java
- login_screen.dart
- PcCard.tsx
- compilerOptions
- colors.dart
- status_card.dart
- org.springframework.security.core.Authentication
- dependencies
- PoleController
- Views
- infu
- post
- call_nurse_button.dart
- .raise
- record.cjs
- ExampleInstrumentedTest.java
- .bedView
- .overview
- Pole
- notify.dart
- TelemetrySample
- main
- .bedViewForBed
- spring
- GoogleButton.tsx
- core.py
- ApiExceptionHandler.java
- mqtt
- AlertItem.tsx
- web/vercel.json
- main.dart
- google_button.dart
- home_screen.dart
- application.yml
- alerts
- datasource
- friendly_header.dart
- export_c.py
- Status
- web_button_web.dart
- BagPhysics
- jpa
- analysis_options.yaml
- widget_test.dart
- Status
- InfusionRecord
- device
- V3__serverless.sql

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
- `Pole` --uses--> `PoleGuard`  [INFERRED]
  simulator/sim.py → ml/infu/core.py
- `Alert` --inherits--> `AlertView`  [EXTRACTED]
  web/src/demo/server.ts → web/src/types.ts
- `main()` --uses--> `Channel`  [INFERRED]
  ml/golden.py → ml/infu/core.py
- `run()` --indirect_call--> `fast_forward()`  [INFERRED]
  ml/experiments/persistence.py → ml/infu/model.py

## Import Cycles
- None detected.

## Communities (131 total, 63 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (60): batteryPct(), buzzerWrite(), CmdMsg, buf, fleet, EvtMsg, buf, flushEvents() (+52 more)

### Community 1 - "AuthController"
Cohesion: 0.06
Nodes (52): active(), Alert, alerts, alertView(), Anomaly, Bed, bedOf(), beds (+44 more)

### Community 2 - "server.ts"
Cohesion: 0.09
Nodes (4): CurrentUser, Alert, AlertRepo, AlertController

### Community 3 - "AppProperties"
Cohesion: 0.06
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 4 - "WardService"
Cohesion: 0.08
Nodes (9): AppProperties, Device, Push, CnnModel, DeviceCommandQueue, DeviceIngestService, DeviceKeyService, DeviceController (+1 more)

### Community 5 - "WebSocketConfig.java"
Cohesion: 0.10
Nodes (33): api(), ApiError, del(), DEMO, post(), act(), DemoChooser(), GoogleBrandButton() (+25 more)

### Community 6 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 7 - "steps"
Cohesion: 0.07
Nodes (6): Mqtt, DeviceToken, EmbeddedBroker, MqttGateway, DeviceTokenRepo, PushService

### Community 8 - "steps"
Cohesion: 0.09
Nodes (5): Google, Jwt, GoogleTokenVerifier, GoogleUser, GoogleTokenVerifierTest

### Community 9 - "app_state.dart"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 10 - "api.dart"
Cohesion: 0.18
Nodes (15): Alerts, BedRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo, AlertService (+7 more)

### Community 11 - "java.util.List"
Cohesion: 0.05
Nodes (30): api, _apply, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner, dispose (+22 more)

### Community 12 - "MqttGateway"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 13 - "App.tsx"
Cohesion: 0.10
Nodes (5): Bed, Pole, Room, RoomRepo, SampleRepo

### Community 14 - "web/package.json"
Cohesion: 0.11
Nodes (3): AssignReq, SnoozeReq, CreateReq

### Community 15 - "Channel"
Cohesion: 0.16
Nodes (15): build(), confusion(), dequantize(), ece(), fast_forward(), fit_temperature(), forward(), im2col() (+7 more)

### Community 16 - "store.ts"
Cohesion: 0.10
Nodes (27): tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react, @types/react-dom, typescript, vite (+19 more)

### Community 18 - "codemap.yml"
Cohesion: 0.12
Nodes (15): save(), connectLive(), poll(), refresh(), alarm(), beep(), AuthState, recount() (+7 more)

### Community 19 - "models.dart"
Cohesion: 0.14
Nodes (9): SocialAccount, Provider, GOOGLE, SocialAccountRepo, AuthController, GoogleLogin, NurseLogin, PasswordChange (+1 more)

### Community 20 - "dependencies"
Cohesion: 0.14
Nodes (5): run(), Channel, Output, windows(), scenario_eval()

### Community 21 - "PatientsPage.tsx"
Cohesion: 0.21
Nodes (19): lucide-react, AI_LABEL, AiLine(), AlertItem(), STYLE, BedDrawer(), Pattern(), Card() (+11 more)

### Community 22 - "Ads1232"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 23 - "golden.py"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 25 - "InfusionController"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 26 - "V1__init.sql"
Cohesion: 0.09
Nodes (16): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+8 more)

### Community 27 - "BedDrawer.tsx"
Cohesion: 0.19
Nodes (19): BedCard(), InfusionPanel(), Probs(), Inf, age(), clock(), COLOR, eta() (+11 more)

### Community 28 - "sim.py"
Cohesion: 0.15
Nodes (6): HttpTransport, inject(), log(), run(), on_connect(), start_control()

### Community 29 - "InfusionService"
Cohesion: 0.10
Nodes (20): Severity, EMERGENCY, INFO, WARNING, Type, BACKFLOW, BAG_CHANGED, BATTERY_LOW (+12 more)

### Community 30 - "Patient"
Cohesion: 0.18
Nodes (7): PrescribeReq, InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 32 - "DemoSeeder"
Cohesion: 0.17
Nodes (9): arr(), cfloat(), main(), load(), main(), _rle(), roughness(), runs() (+1 more)

### Community 34 - "WardPage.tsx"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 35 - "google_auth.dart"
Cohesion: 0.22
Nodes (9): cases(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event, random_spec() (+1 more)

### Community 36 - "dashboard-app/package.json"
Cohesion: 0.21
Nodes (14): react, react-router-dom, App(), Layout(), NAV, disconnectLive(), AppDownload(), Info (+6 more)

### Community 37 - "DatabaseUrlEnvironment.java"
Cohesion: 0.16
Nodes (16): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+8 more)

### Community 40 - "login_screen.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 41 - "PcCard.tsx"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 42 - "compilerOptions"
Cohesion: 0.12
Nodes (15): SERVER, jobs, ping, name, on, schedule, workflow_dispatch, permissions (+7 more)

### Community 43 - "colors.dart"
Cohesion: 0.21
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 44 - "status_card.dart"
Cohesion: 0.34
Nodes (10): qrcode, AdmitModal(), AppQr(), Link, PatientQr(), Btn(), Modal(), PatientsPage() (+2 more)

### Community 45 - "org.springframework.security.core.Authentication"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 46 - "dependencies"
Cohesion: 0.21
Nodes (12): startDemo(), ago(), call(), DOT, endsAt(), friendly(), Note, PatientLive() (+4 more)

### Community 47 - "PoleController"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 48 - "Views"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 49 - "infu"
Cohesion: 0.15
Nodes (11): MediPoleApp, GoogleBrandButton, HomeScreen, FriendlyHeader, build, friendlyEta, friendlyPhase, inf (+3 more)

### Community 50 - "post"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 51 - "call_nurse_button.dart"
Cohesion: 0.27
Nodes (10): PcCard(), askNotify(), emit(), installed(), InstallEvent, NATIVE_APP, notifyState(), promptInstall() (+2 more)

### Community 52 - ".raise"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 53 - "record.cjs"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 54 - "ExampleInstrumentedTest.java"
Cohesion: 0.15
Nodes (13): react-dom, recharts, @stomp/stompjs, zustand, dependencies, lucide-react@^0.460.0, qrcode@^1.5.4, react@^19.0.0 (+5 more)

### Community 57 - "Pole"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 59 - "TelemetrySample"
Cohesion: 0.22
Nodes (3): main(), pole_cases(), PoleGuard

### Community 61 - ".bedViewForBed"
Cohesion: 0.22
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 62 - "spring"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 65 - "ApiExceptionHandler.java"
Cohesion: 0.28
Nodes (4): icon(), load_mark(), main(), save()

### Community 67 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 68 - "AlertItem.tsx"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 69 - "web/vercel.json"
Cohesion: 0.25
Nodes (3): appState, build, main

### Community 70 - "main.dart"
Cohesion: 0.25
Nodes (3): build, GoogleButton, label

### Community 72 - "home_screen.dart"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 73 - "application.yml"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 74 - "alerts"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 75 - "datasource"
Cohesion: 0.29
Nodes (4): build, live, onAccount, s

### Community 76 - "friendly_header.dart"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 79 - "web_button_web.dart"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 80 - "BagPhysics"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 82 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 83 - "widget_test.dart"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 84 - "Status"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **189 isolated node(s):** `buf`, `fleet`, `buf`, `api`, `_apply` (+184 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 729 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **63 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `api.dart` to `server.ts`, `WardService`, `steps`, `numpy`, `Type`, `Patient`, `colors.dart`, `.overview`, `core.py`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **What connects `buf`, `fleet`, `buf` to the rest of the system?**
  _189 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05201292976785189 - nodes in this community are weakly interconnected._
- **Why does `RecordRepo` connect `api.dart` to `server.ts`, `WardService`, `App.tsx`, `Patient`, `PatientController`, `colors.dart`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.06327683615819209 - nodes in this community are weakly interconnected._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09273182957393483 - nodes in this community are weakly interconnected._
- **Should `AppProperties` be split into smaller, more focused modules?**
  _Cohesion score 0.06294326241134751 - nodes in this community are weakly interconnected._