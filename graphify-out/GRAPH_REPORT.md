# Graph Report - INFUTECH  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1750 nodes · 3766 edges · 135 communities (70 shown, 65 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 228 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f11e2573`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- infu_pole.ino
- AuthController
- server.ts
- JwtService
- steps
- web/package.json
- steps
- app_state.dart
- WardService
- api.dart
- MqttGateway
- PatientsPage.tsx
- org.springframework.security.core.Authentication
- SettingsPage.tsx
- store.ts
- org.springframework.data.jpa.repository.JpaRepository
- Channel
- numpy
- codemap.yml
- WardPage.tsx
- dependencies
- models.dart
- Ads1232
- BedDrawer.tsx
- golden.py
- Type
- InfusionService
- sim.py
- PatientController
- App.tsx
- Views
- V1__init.sql
- DeviceKeyService
- InfusionController
- AppProperties
- DatabaseUrlEnvironment.java
- PoleController
- AuthController.java
- google_auth.dart
- dashboard-app/package.json
- keepalive.yml
- post
- google_button.dart
- login_screen.dart
- DemoSeeder
- compilerOptions
- colors.dart
- status_card.dart
- infu
- PatientLive.tsx
- call_nurse_button.dart
- record.cjs
- DeviceTokenRepo
- Pole
- ExampleInstrumentedTest.java
- Alert
- AlertController
- notify.dart
- TelemetrySample
- main
- .raise
- Nurse
- ApiExceptionHandler.java
- spring
- make_icons.py
- mqtt
- web/vercel.json
- main.dart
- home_screen.dart
- CnnModel
- persistence.py
- application.yml
- alerts
- datasource
- export_c.py
- Status
- web_button_web.dart
- BagPhysics
- jpa
- analysis_options.yaml
- widget_test.dart
- device
- V3__serverless.sql
- com.getcapacitor.BridgeActivity
- server/vercel.json
- AppState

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

## Communities (135 total, 65 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (60): batteryPct(), buzzerWrite(), CmdMsg, buf, fleet, EvtMsg, buf, flushEvents() (+52 more)

### Community 1 - "AuthController"
Cohesion: 0.06
Nodes (13): Google, SocialAccount, Provider, GOOGLE, SocialAccountRepo, GoogleTokenVerifier, GoogleUser, AuthController (+5 more)

### Community 2 - "server.ts"
Cohesion: 0.08
Nodes (44): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+36 more)

### Community 3 - "JwtService"
Cohesion: 0.06
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 4 - "steps"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 5 - "web/package.json"
Cohesion: 0.07
Nodes (39): react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react, @types/react-dom (+31 more)

### Community 6 - "steps"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 7 - "app_state.dart"
Cohesion: 0.05
Nodes (30): api, _apply, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner, dispose (+22 more)

### Community 8 - "WardService"
Cohesion: 0.19
Nodes (13): Alerts, AlertRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo, AlertService (+5 more)

### Community 9 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 10 - "MqttGateway"
Cohesion: 0.09
Nodes (4): MqttGateway, DeviceCommandQueue, DeviceIngestService, DeviceController

### Community 11 - "PatientsPage.tsx"
Cohesion: 0.18
Nodes (23): lucide-react, qrcode, react, AdmitModal(), save(), AppQr(), Link, PatientQr() (+15 more)

### Community 13 - "SettingsPage.tsx"
Cohesion: 0.13
Nodes (19): DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text, Window, PcCard() (+11 more)

### Community 14 - "store.ts"
Cohesion: 0.13
Nodes (14): startDemo(), connectLive(), poll(), alarm(), beep(), AuthState, recount(), SEV (+6 more)

### Community 15 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.15
Nodes (4): Bed, Room, BedRepo, RoomRepo

### Community 16 - "Channel"
Cohesion: 0.14
Nodes (5): run(), Channel, Output, windows(), scenario_eval()

### Community 17 - "numpy"
Cohesion: 0.19
Nodes (14): confusion(), dequantize(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init() (+6 more)

### Community 18 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 19 - "WardPage.tsx"
Cohesion: 0.18
Nodes (19): recharts, AI_LABEL, AiLine(), AlertItem(), STYLE, BedDrawer(), Pattern(), Card() (+11 more)

### Community 20 - "dependencies"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 22 - "models.dart"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 23 - "Ads1232"
Cohesion: 0.09
Nodes (16): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+8 more)

### Community 24 - "BedDrawer.tsx"
Cohesion: 0.19
Nodes (19): BedCard(), InfusionPanel(), Probs(), Inf, age(), clock(), COLOR, eta() (+11 more)

### Community 26 - "golden.py"
Cohesion: 0.19
Nodes (10): cases(), build(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 27 - "Type"
Cohesion: 0.10
Nodes (20): Severity, EMERGENCY, INFO, WARNING, Type, BACKFLOW, BAG_CHANGED, BATTERY_LOW (+12 more)

### Community 28 - "InfusionService"
Cohesion: 0.22
Nodes (3): InfusionRecord, InfusionService, PrescribeReq

### Community 29 - "sim.py"
Cohesion: 0.15
Nodes (4): HttpTransport, inject(), run(), start_control()

### Community 30 - "PatientController"
Cohesion: 0.14
Nodes (5): Infusion, Patient, PatientController, AdmitReq, UpdateReq

### Community 31 - "App.tsx"
Cohesion: 0.20
Nodes (14): react-router-dom, ApiError, DEMO, App(), Layout(), NAV, disconnectLive(), AppDownload() (+6 more)

### Community 32 - "Views"
Cohesion: 0.14
Nodes (16): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+8 more)

### Community 33 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 35 - "InfusionController"
Cohesion: 0.21
Nodes (6): InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 36 - "AppProperties"
Cohesion: 0.15
Nodes (6): AppProperties, Device, Jwt, Mqtt, Push, EmbeddedBroker

### Community 40 - "PoleController"
Cohesion: 0.19
Nodes (4): PoleController, BindReq, BuzzerReq, CreateReq

### Community 42 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 43 - "dashboard-app/package.json"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 44 - "keepalive.yml"
Cohesion: 0.12
Nodes (15): SERVER, jobs, ping, name, on, schedule, workflow_dispatch, permissions (+7 more)

### Community 45 - "post"
Cohesion: 0.22
Nodes (15): api(), del(), post(), act(), issue(), PolesPage(), bind(), create() (+7 more)

### Community 46 - "google_button.dart"
Cohesion: 0.14
Nodes (9): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, FriendlyHeader, MedicationInfoCard (+1 more)

### Community 47 - "login_screen.dart"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 48 - "DemoSeeder"
Cohesion: 0.21
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 49 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 50 - "colors.dart"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 51 - "status_card.dart"
Cohesion: 0.15
Nodes (9): build, live, onAccount, s, build, friendlyEta, friendlyPhase, inf (+1 more)

### Community 52 - "infu"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 53 - "PatientLive.tsx"
Cohesion: 0.22
Nodes (11): ago(), call(), DOT, endsAt(), friendly(), Note, PatientLive(), Ring() (+3 more)

### Community 54 - "call_nurse_button.dart"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 55 - "record.cjs"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 56 - "DeviceTokenRepo"
Cohesion: 0.29
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 57 - "Pole"
Cohesion: 0.35
Nodes (3): log(), Pole, on_connect()

### Community 59 - "Alert"
Cohesion: 0.17
Nodes (5): Alert, Status, ACKED, OPEN, RESOLVED

### Community 60 - "AlertController"
Cohesion: 0.29
Nodes (3): AlertController, AssignReq, SnoozeReq

### Community 61 - "notify.dart"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 62 - "TelemetrySample"
Cohesion: 0.24
Nodes (3): TelemetrySample, Key, SampleRepo

### Community 63 - "main"
Cohesion: 0.22
Nodes (3): main(), pole_cases(), PoleGuard

### Community 65 - "Nurse"
Cohesion: 0.20
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 67 - "spring"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 68 - "make_icons.py"
Cohesion: 0.28
Nodes (4): icon(), load_mark(), main(), save()

### Community 69 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 70 - "web/vercel.json"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 71 - "main.dart"
Cohesion: 0.25
Nodes (3): appState, build, main

### Community 76 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 77 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 78 - "datasource"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 79 - "export_c.py"
Cohesion: 0.38
Nodes (3): arr(), cfloat(), main()

### Community 80 - "Status"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 84 - "jpa"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 85 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 87 - "device"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 88 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **189 isolated node(s):** `buf`, `fleet`, `buf`, `GOOGLE`, `GRAPHIFY_BACKEND` (+184 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 721 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **65 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `MqttGateway`, `org.springframework.security.core.Authentication`, `org.springframework.data.jpa.repository.JpaRepository`, `.bedView`, `org.springframework.transaction.annotation.Transactional`, `PatientController`, `InfusionController`, `PoleController`, `AuthController.java`, `DemoSeeder`, `AlertController`, `.overview`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **What connects `buf`, `fleet`, `buf` to the rest of the system?**
  _189 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05134825014343087 - nodes in this community are weakly interconnected._
- **Why does `AlertService` connect `WardService` to `MqttGateway`, `org.springframework.security.core.Authentication`, `org.springframework.transaction.annotation.Transactional`, `Type`, `InfusionService`, `.onEvent`, `AuthController.java`, `DeviceTokenRepo`, `Alert`, `AlertController`, `.raise`, `Nurse`, `.overview`, `.alert`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.05926251097453907 - nodes in this community are weakly interconnected._
- **Why does `Alert` connect `Alert` to `WardService`, `org.springframework.data.jpa.repository.JpaRepository`, `.bedView`, `Type`, `instant`, `AuthController.java`, `Nurse`, `.overview`, `.alert`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0784313725490196 - nodes in this community are weakly interconnected._