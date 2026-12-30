# Graph Report - INFUTECH  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1733 nodes · 3745 edges · 132 communities (67 shown, 65 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 228 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6aa46b66`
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
- .of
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
- `main()` --uses--> `Channel`  [INFERRED]
  ml/golden.py → ml/infu/core.py
- `Alert` --inherits--> `AlertView`  [EXTRACTED]
  web/src/demo/server.ts → web/src/types.ts
- `muteAll()` --calls--> `post()`  [EXTRACTED]
  web/src/pages/WardPage.tsx → web/src/api.ts

## Import Cycles
- None detected.

## Communities (132 total, 65 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (60): batteryPct(), buzzerWrite(), CmdMsg, buf, fleet, EvtMsg, buf, flushEvents() (+52 more)

### Community 1 - "AuthController"
Cohesion: 0.06
Nodes (14): Google, Jwt, SocialAccount, Provider, GOOGLE, SocialAccountRepo, GoogleTokenVerifier, GoogleUser (+6 more)

### Community 2 - "server.ts"
Cohesion: 0.08
Nodes (12): Alert, Infusion, Nurse, Role, HEAD, NURSE, AlertRepo, InfusionRepo (+4 more)

### Community 3 - "AppProperties"
Cohesion: 0.08
Nodes (44): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+36 more)

### Community 5 - "WebSocketConfig.java"
Cohesion: 0.07
Nodes (3): SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 6 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 7 - "steps"
Cohesion: 0.09
Nodes (8): AppProperties, Device, Push, JwtService, DeviceCommandQueue, DeviceIngestService, DeviceKeyService, DeviceController

### Community 8 - "steps"
Cohesion: 0.07
Nodes (39): react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react, @types/react-dom (+31 more)

### Community 9 - "app_state.dart"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 10 - "api.dart"
Cohesion: 0.05
Nodes (30): api, _apply, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner, dispose (+22 more)

### Community 11 - "java.util.List"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 12 - "MqttGateway"
Cohesion: 0.19
Nodes (12): Alerts, MqttGateway, BedRepo, PatientRepo, PoleRepo, RecordRepo, AlertService, Broadcaster (+4 more)

### Community 13 - "App.tsx"
Cohesion: 0.20
Nodes (21): lucide-react, react, BedCard(), PRESETS, Card(), CardTitle(), Empty(), Field() (+13 more)

### Community 14 - "web/package.json"
Cohesion: 0.16
Nodes (22): recharts, InfusionPanel(), Probs(), DemoError, Inf, clock(), COLOR, eta() (+14 more)

### Community 15 - "Channel"
Cohesion: 0.13
Nodes (5): Room, Ward, RoomRepo, WardRepo, DemoSeeder

### Community 16 - "store.ts"
Cohesion: 0.14
Nodes (5): run(), Channel, Output, windows(), scenario_eval()

### Community 17 - "numpy"
Cohesion: 0.14
Nodes (3): MeController, TokenReq, NurseView

### Community 18 - "codemap.yml"
Cohesion: 0.19
Nodes (14): confusion(), dequantize(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init() (+6 more)

### Community 19 - "models.dart"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 20 - "dependencies"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 23 - "golden.py"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 24 - "Type"
Cohesion: 0.09
Nodes (16): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+8 more)

### Community 25 - "InfusionController"
Cohesion: 0.14
Nodes (13): save(), PrescribeModal(), save(), startDemo(), connectLive(), poll(), refresh(), alarm() (+5 more)

### Community 26 - "V1__init.sql"
Cohesion: 0.19
Nodes (10): cases(), build(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 27 - "BedDrawer.tsx"
Cohesion: 0.10
Nodes (20): Severity, EMERGENCY, INFO, WARNING, Type, BACKFLOW, BAG_CHANGED, BATTERY_LOW (+12 more)

### Community 28 - "sim.py"
Cohesion: 0.18
Nodes (7): PrescribeReq, InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 29 - "InfusionService"
Cohesion: 0.13
Nodes (14): DEMO, DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text, Window (+6 more)

### Community 31 - ".onEvent"
Cohesion: 0.15
Nodes (4): HttpTransport, inject(), run(), start_control()

### Community 32 - "DemoSeeder"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 33 - "PatientController"
Cohesion: 0.17
Nodes (4): Patient, PatientController, AdmitReq, UpdateReq

### Community 34 - "WardPage.tsx"
Cohesion: 0.30
Nodes (13): qrcode, AdmitModal(), AppQr(), BedDrawer(), Link, PatientQr(), Btn(), Modal() (+5 more)

### Community 35 - "google_auth.dart"
Cohesion: 0.21
Nodes (13): react-router-dom, App(), Layout(), NAV, disconnectLive(), AppDownload(), Info, KINDS (+5 more)

### Community 37 - "DatabaseUrlEnvironment.java"
Cohesion: 0.20
Nodes (15): api(), ApiError, del(), post(), act(), issue(), PolesPage(), bind() (+7 more)

### Community 38 - ".of"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 40 - "login_screen.dart"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 41 - "PcCard.tsx"
Cohesion: 0.12
Nodes (15): SERVER, jobs, ping, name, on, schedule, workflow_dispatch, permissions (+7 more)

### Community 43 - "colors.dart"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 44 - "status_card.dart"
Cohesion: 0.25
Nodes (4): AlertController, AssignReq, SnoozeReq, AlertView

### Community 45 - "org.springframework.security.core.Authentication"
Cohesion: 0.20
Nodes (14): Views, BedView, Color, EMPTY, GRAY, GREEN, ORANGE, RED (+6 more)

### Community 46 - "dependencies"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 47 - "PoleController"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 48 - "Views"
Cohesion: 0.15
Nodes (11): MediPoleApp, GoogleBrandButton, HomeScreen, FriendlyHeader, build, friendlyEta, friendlyPhase, inf (+3 more)

### Community 49 - "infu"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 50 - "post"
Cohesion: 0.27
Nodes (10): PcCard(), askNotify(), emit(), installed(), InstallEvent, NATIVE_APP, notifyState(), promptInstall() (+2 more)

### Community 51 - "call_nurse_button.dart"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 52 - ".raise"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 53 - "record.cjs"
Cohesion: 0.29
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 54 - "ExampleInstrumentedTest.java"
Cohesion: 0.35
Nodes (3): log(), Pole, on_connect()

### Community 58 - "notify.dart"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 60 - "main"
Cohesion: 0.22
Nodes (3): main(), pole_cases(), PoleGuard

### Community 61 - ".bedViewForBed"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 65 - "ApiExceptionHandler.java"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 66 - ".alert"
Cohesion: 0.33
Nodes (6): AI_LABEL, AiLine(), AlertItem(), STYLE, Pattern(), ago()

### Community 67 - "mqtt"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 68 - "AlertItem.tsx"
Cohesion: 0.25
Nodes (3): appState, build, main

### Community 69 - "web/vercel.json"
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
Cohesion: 0.38
Nodes (3): arr(), cfloat(), main()

### Community 77 - "export_c.py"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 80 - "BagPhysics"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 81 - "jpa"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 83 - "widget_test.dart"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 84 - "Status"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 85 - "InfusionRecord"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **189 isolated node(s):** `buf`, `fleet`, `buf`, `GOOGLE`, `api` (+184 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 713 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **65 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `MqttGateway` to `server.ts`, `WardService`, `steps`, `Channel`, `numpy`, `PatientsPage.tsx`, `sim.py`, `PatientController`, `dashboard-app/package.json`, `status_card.dart`, `Pole`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **What connects `buf`, `fleet`, `buf` to the rest of the system?**
  _189 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05134825014343087 - nodes in this community are weakly interconnected._
- **Why does `AlertService` connect `MqttGateway` to `server.ts`, `WardService`, `steps`, `numpy`, `BedDrawer.tsx`, `PatientController`, `MeController.java`, `status_card.dart`, `record.cjs`, `.overview`, `core.py`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.0579476861167002 - nodes in this community are weakly interconnected._
- **Why does `DeviceIngestService` connect `steps` to `server.ts`, `MqttGateway`, `Channel`, `Patient`, `PatientController`, `MeController.java`, `spring`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07616892911010557 - nodes in this community are weakly interconnected._