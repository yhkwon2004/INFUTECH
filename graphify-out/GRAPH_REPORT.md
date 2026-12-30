# Graph Report - INFUTECH  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1791 nodes · 3853 edges · 135 communities (72 shown, 63 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 230 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bbcacaff`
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
- Ads1232
- golden.py
- Type
- InfusionController
- V1__init.sql
- BedDrawer.tsx
- sim.py
- InfusionService
- Patient
- .onEvent
- DemoSeeder
- PatientController
- WardPage.tsx
- google_auth.dart
- dashboard-app/package.json
- DatabaseUrlEnvironment.java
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
- .alert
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
- com.getcapacitor.BridgeActivity
- server/vercel.json
- AppState
- app/build.gradle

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
- `DemoPanel()` --calls--> `Play`  [EXTRACTED]
  web/src/components/DemoPanel.tsx → web/src/demo/server.ts
- `Alert` --inherits--> `AlertView`  [EXTRACTED]
  web/src/demo/server.ts → web/src/types.ts
- `main()` --uses--> `Channel`  [INFERRED]
  ml/golden.py → ml/infu/core.py

## Import Cycles
- None detected.

## Communities (135 total, 63 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (60): batteryPct(), buzzerWrite(), CmdMsg, buf, fleet, EvtMsg, buf, flushEvents() (+52 more)

### Community 1 - "AuthController"
Cohesion: 0.05
Nodes (62): DT, Kf, kfInit(), kfStep(), median(), active(), Alert, alerts (+54 more)

### Community 2 - "server.ts"
Cohesion: 0.08
Nodes (12): SocialAccount, Provider, GOOGLE, SocialAccountRepo, GoogleTokenVerifier, GoogleUser, AuthController, GoogleLogin (+4 more)

### Community 3 - "AppProperties"
Cohesion: 0.07
Nodes (6): Mqtt, EmbeddedBroker, MqttGateway, DeviceCommandQueue, DeviceIngestService, DeviceController

### Community 5 - "WebSocketConfig.java"
Cohesion: 0.06
Nodes (3): SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 6 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 7 - "steps"
Cohesion: 0.07
Nodes (39): react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react, @types/react-dom (+31 more)

### Community 8 - "steps"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 9 - "app_state.dart"
Cohesion: 0.05
Nodes (30): api, _apply, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner, dispose (+22 more)

### Community 10 - "api.dart"
Cohesion: 0.17
Nodes (12): AlertRepo, BedRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo, Broadcaster (+4 more)

### Community 11 - "java.util.List"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 12 - "MqttGateway"
Cohesion: 0.11
Nodes (5): Bed, Infusion, Room, RoomRepo, SampleRepo

### Community 13 - "App.tsx"
Cohesion: 0.13
Nodes (18): react-router-dom, App(), Layout(), connectLive(), disconnectLive(), poll(), AppDownload(), alarm() (+10 more)

### Community 14 - "web/package.json"
Cohesion: 0.15
Nodes (16): build(), confusion(), dequantize(), ece(), fast_forward(), fit_temperature(), forward(), im2col() (+8 more)

### Community 15 - "Channel"
Cohesion: 0.20
Nodes (19): qrcode, AdmitModal(), save(), AppQr(), BedDrawer(), reload(), Link, PatientQr() (+11 more)

### Community 16 - "store.ts"
Cohesion: 0.12
Nodes (22): Inf, startDemo(), ago(), call(), DOT, endsAt(), friendly(), Note (+14 more)

### Community 17 - "numpy"
Cohesion: 0.10
Nodes (6): AppProperties, Alerts, Device, Google, Jwt, Push

### Community 18 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 19 - "models.dart"
Cohesion: 0.12
Nodes (17): ApiError, DEMO, DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text (+9 more)

### Community 20 - "dependencies"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 22 - "Ads1232"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 23 - "golden.py"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 24 - "Type"
Cohesion: 0.09
Nodes (16): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+8 more)

### Community 25 - "InfusionController"
Cohesion: 0.23
Nodes (17): recharts, api(), AlertItem(), Card(), CardTitle(), Empty(), input, PageHeader() (+9 more)

### Community 26 - "V1__init.sql"
Cohesion: 0.12
Nodes (3): JwtService, Pole, DeviceKeyService

### Community 27 - "BedDrawer.tsx"
Cohesion: 0.14
Nodes (4): HttpTransport, inject(), run(), start_control()

### Community 29 - "InfusionService"
Cohesion: 0.22
Nodes (3): InfusionRecord, InfusionService, PrescribeReq

### Community 30 - "Patient"
Cohesion: 0.18
Nodes (15): lucide-react, react, DemoPanel(), NAV, PcCard(), Info, KINDS, askNotify() (+7 more)

### Community 31 - ".onEvent"
Cohesion: 0.10
Nodes (20): Severity, EMERGENCY, INFO, WARNING, Type, BACKFLOW, BAG_CHANGED, BATTERY_LOW (+12 more)

### Community 32 - "DemoSeeder"
Cohesion: 0.19
Nodes (6): InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 33 - "PatientController"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 34 - "WardPage.tsx"
Cohesion: 0.18
Nodes (9): load(), main(), _rle(), roughness(), runs(), segment(), kalman(), main() (+1 more)

### Community 35 - "google_auth.dart"
Cohesion: 0.22
Nodes (9): cases(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event, random_spec() (+1 more)

### Community 36 - "dashboard-app/package.json"
Cohesion: 0.18
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 37 - "DatabaseUrlEnvironment.java"
Cohesion: 0.17
Nodes (4): PoleController, BindReq, BuzzerReq, CreateReq

### Community 40 - "login_screen.dart"
Cohesion: 0.18
Nodes (4): Patient, PatientController, AdmitReq, UpdateReq

### Community 41 - "PcCard.tsx"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 42 - "compilerOptions"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 43 - "colors.dart"
Cohesion: 0.12
Nodes (15): SERVER, jobs, ping, name, on, schedule, workflow_dispatch, permissions (+7 more)

### Community 44 - "status_card.dart"
Cohesion: 0.14
Nodes (9): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, FriendlyHeader, MedicationInfoCard (+1 more)

### Community 45 - "org.springframework.security.core.Authentication"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 46 - "dependencies"
Cohesion: 0.22
Nodes (3): AlertController, AssignReq, SnoozeReq

### Community 47 - "PoleController"
Cohesion: 0.22
Nodes (14): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+6 more)

### Community 48 - "Views"
Cohesion: 0.21
Nodes (14): del(), post(), act(), issue(), PolesPage(), bind(), create(), issue() (+6 more)

### Community 49 - "infu"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 50 - "post"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 51 - "call_nurse_button.dart"
Cohesion: 0.15
Nodes (9): build, live, onAccount, s, build, friendlyEta, friendlyPhase, inf (+1 more)

### Community 52 - ".raise"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 53 - "record.cjs"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 54 - "ExampleInstrumentedTest.java"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 55 - ".bedView"
Cohesion: 0.29
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 56 - ".overview"
Cohesion: 0.35
Nodes (3): log(), Pole, on_connect()

### Community 57 - "Pole"
Cohesion: 0.36
Nodes (10): BedCard(), InfusionPanel(), Probs(), clock(), COLOR, eta(), LABEL, PHASE (+2 more)

### Community 60 - "main"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 61 - ".bedViewForBed"
Cohesion: 0.22
Nodes (3): main(), pole_cases(), PoleGuard

### Community 63 - "GoogleButton.tsx"
Cohesion: 0.22
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 65 - "ApiExceptionHandler.java"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 67 - "mqtt"
Cohesion: 0.28
Nodes (4): icon(), load_mark(), main(), save()

### Community 68 - "AlertItem.tsx"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 69 - "web/vercel.json"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 70 - "main.dart"
Cohesion: 0.25
Nodes (3): appState, build, main

### Community 73 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 74 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 75 - "datasource"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 77 - "export_c.py"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 80 - "BagPhysics"
Cohesion: 0.47
Nodes (3): arr(), cfloat(), main()

### Community 82 - "analysis_options.yaml"
Cohesion: 0.47
Nodes (4): AI_LABEL, AiLine(), STYLE, Pattern()

### Community 83 - "widget_test.dart"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 84 - "Status"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 86 - "device"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 87 - "V3__serverless.sql"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 88 - "com.getcapacitor.BridgeActivity"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **189 isolated node(s):** `buf`, `fleet`, `buf`, `Api`, `base` (+184 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 733 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **63 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `api.dart` to `server.ts`, `AppProperties`, `WardService`, `PatientsPage.tsx`, `sim.py`, `DemoSeeder`, `dashboard-app/package.json`, `DatabaseUrlEnvironment.java`, `login_screen.dart`, `dependencies`, `TelemetrySample`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **What connects `buf`, `fleet`, `buf` to the rest of the system?**
  _189 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05201292976785189 - nodes in this community are weakly interconnected._
- **Why does `Channel` connect `Ads1232` to `web/package.json`, `BedDrawer.tsx`, `google_auth.dart`, `.overview`, `.bedViewForBed`, `web_button_web.dart`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.05271629778672032 - nodes in this community are weakly interconnected._
- **Why does `DemoSeeder` connect `dashboard-app/package.json` to `AppProperties`, `api.dart`, `MqttGateway`, `numpy`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08246753246753247 - nodes in this community are weakly interconnected._