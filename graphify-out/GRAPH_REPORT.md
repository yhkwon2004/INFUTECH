# Graph Report - INFUTECH  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1700 nodes · 3668 edges · 129 communities (67 shown, 62 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 227 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0248cb39`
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
- .onEvent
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
- Pole
- notify.dart
- TelemetrySample
- main
- spring
- GoogleButton.tsx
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
- jpa
- analysis_options.yaml
- widget_test.dart
- Status
- InfusionRecord
- device
- V3__serverless.sql
- com.getcapacitor.BridgeActivity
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

## Communities (129 total, 62 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (60): batteryPct(), buzzerWrite(), CmdMsg, buf, fleet, EvtMsg, buf, flushEvents() (+52 more)

### Community 1 - "AuthController"
Cohesion: 0.08
Nodes (12): SocialAccount, Provider, GOOGLE, SocialAccountRepo, GoogleTokenVerifier, GoogleUser, AuthController, GoogleLogin (+4 more)

### Community 2 - "server.ts"
Cohesion: 0.08
Nodes (45): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+37 more)

### Community 3 - "AppProperties"
Cohesion: 0.10
Nodes (6): CurrentUser, Alert, Status, ACKED, OPEN, RESOLVED

### Community 4 - "WardService"
Cohesion: 0.07
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 5 - "WebSocketConfig.java"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 6 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.07
Nodes (40): qrcode, react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react (+32 more)

### Community 7 - "steps"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 8 - "steps"
Cohesion: 0.11
Nodes (10): Pole, MqttGateway, BedRepo, PoleRepo, Broadcaster, DeviceKeyService, WardService, DeviceController (+2 more)

### Community 9 - "app_state.dart"
Cohesion: 0.05
Nodes (30): api, _apply, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner, dispose (+22 more)

### Community 10 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 11 - "java.util.List"
Cohesion: 0.11
Nodes (5): Bed, Infusion, Patient, Room, RoomRepo

### Community 12 - "MqttGateway"
Cohesion: 0.16
Nodes (13): Alerts, AlertRepo, InfusionRepo, NurseRepo, PatientRepo, RecordRepo, AlertService, CnnModel (+5 more)

### Community 13 - "App.tsx"
Cohesion: 0.13
Nodes (23): api(), ApiError, del(), post(), act(), DemoChooser(), GoogleBrandButton(), GoogleButton() (+15 more)

### Community 14 - "web/package.json"
Cohesion: 0.12
Nodes (16): save(), save(), connectLive(), poll(), refresh(), alarm(), beep(), AuthState (+8 more)

### Community 15 - "Channel"
Cohesion: 0.19
Nodes (21): lucide-react, recharts, AI_LABEL, AiLine(), AlertItem(), STYLE, BedCard(), Pattern() (+13 more)

### Community 17 - "numpy"
Cohesion: 0.14
Nodes (5): run(), Channel, Output, windows(), scenario_eval()

### Community 18 - "codemap.yml"
Cohesion: 0.22
Nodes (19): AdmitModal(), BedDrawer(), InfusionPanel(), Probs(), PrescribeModal(), PRESETS, Btn(), Field() (+11 more)

### Community 19 - "models.dart"
Cohesion: 0.19
Nodes (14): confusion(), dequantize(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init() (+6 more)

### Community 20 - "dependencies"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 21 - "PatientsPage.tsx"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 22 - "Ads1232"
Cohesion: 0.17
Nodes (17): react, react-router-dom, DEMO, App(), AppQr(), Layout(), NAV, disconnectLive() (+9 more)

### Community 23 - "golden.py"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 24 - "Type"
Cohesion: 0.09
Nodes (16): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+8 more)

### Community 25 - "InfusionController"
Cohesion: 0.14
Nodes (3): TokenReq, BindReq, CreateReq

### Community 26 - "V1__init.sql"
Cohesion: 0.19
Nodes (10): cases(), build(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 27 - "BedDrawer.tsx"
Cohesion: 0.14
Nodes (3): AlertController, AssignReq, SnoozeReq

### Community 28 - "sim.py"
Cohesion: 0.10
Nodes (20): Severity, EMERGENCY, INFO, WARNING, Type, BACKFLOW, BAG_CHANGED, BATTERY_LOW (+12 more)

### Community 29 - "InfusionService"
Cohesion: 0.22
Nodes (3): InfusionRecord, InfusionService, PrescribeReq

### Community 30 - "Patient"
Cohesion: 0.15
Nodes (4): HttpTransport, inject(), run(), start_control()

### Community 31 - ".onEvent"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 33 - "PatientController"
Cohesion: 0.16
Nodes (3): PatientController, AdmitReq, UpdateReq

### Community 34 - "WardPage.tsx"
Cohesion: 0.21
Nodes (6): InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 35 - "google_auth.dart"
Cohesion: 0.17
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 36 - "dashboard-app/package.json"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 37 - "DatabaseUrlEnvironment.java"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 38 - ".of"
Cohesion: 0.14
Nodes (9): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, FriendlyHeader, MedicationInfoCard (+1 more)

### Community 39 - "MeController.java"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 41 - "PcCard.tsx"
Cohesion: 0.26
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 42 - "compilerOptions"
Cohesion: 0.22
Nodes (14): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+6 more)

### Community 43 - "colors.dart"
Cohesion: 0.20
Nodes (12): Inf, Row, NO_BEDS, Color, Counts, InfusionView, NurseView, PatientView (+4 more)

### Community 44 - "status_card.dart"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 45 - "org.springframework.security.core.Authentication"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 46 - "dependencies"
Cohesion: 0.15
Nodes (9): build, live, onAccount, s, build, friendlyEta, friendlyPhase, inf (+1 more)

### Community 47 - "PoleController"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 48 - "Views"
Cohesion: 0.27
Nodes (10): PcCard(), askNotify(), emit(), installed(), InstallEvent, NATIVE_APP, notifyState(), promptInstall() (+2 more)

### Community 49 - "infu"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 50 - "post"
Cohesion: 0.21
Nodes (5): AppProperties, Device, Google, Jwt, Push

### Community 51 - "call_nurse_button.dart"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 52 - ".raise"
Cohesion: 0.35
Nodes (3): log(), Pole, on_connect()

### Community 55 - ".bedView"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 58 - "notify.dart"
Cohesion: 0.24
Nodes (3): TelemetrySample, Key, SampleRepo

### Community 59 - "TelemetrySample"
Cohesion: 0.20
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 60 - "main"
Cohesion: 0.22
Nodes (3): main(), pole_cases(), PoleGuard

### Community 63 - "GoogleButton.tsx"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 67 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 68 - "AlertItem.tsx"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 69 - "web/vercel.json"
Cohesion: 0.25
Nodes (3): appState, build, main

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
Cohesion: 0.38
Nodes (3): arr(), cfloat(), main()

### Community 76 - "friendly_header.dart"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 82 - "analysis_options.yaml"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 83 - "widget_test.dart"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 85 - "InfusionRecord"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 86 - "device"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **189 isolated node(s):** `buf`, `fleet`, `buf`, `GOOGLE`, `Api` (+184 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 696 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **62 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `steps` to `AppProperties`, `MqttGateway`, `store.ts`, `InfusionController`, `BedDrawer.tsx`, `PatientController`, `WardPage.tsx`, `google_auth.dart`, `PcCard.tsx`, `BagPhysics`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **What connects `buf`, `fleet`, `buf` to the rest of the system?**
  _189 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05134825014343087 - nodes in this community are weakly interconnected._
- **Why does `MqttGateway` connect `steps` to `AppProperties`, `MqttGateway`, `InfusionService`, `DemoSeeder`, `login_screen.dart`, `PcCard.tsx`, `Pole`, `core.py`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.08148148148148149 - nodes in this community are weakly interconnected._
- **Why does `AlertService` connect `MqttGateway` to `AppProperties`, `steps`, `BedDrawer.tsx`, `sim.py`, `InfusionService`, `DemoSeeder`, `PatientController`, `PcCard.tsx`, `ExampleInstrumentedTest.java`, `TelemetrySample`, `.alert`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._