# Graph Report - INFUTECH  (2026-12-16)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1643 nodes · 3521 edges · 107 communities (64 shown, 43 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 206 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `38df81dc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AuthController
- infu_pole.ino
- java.util.List
- server.ts
- WebSocketConfig.java
- WardService
- AppProperties
- steps
- web/package.json
- app_state.dart
- steps
- api.dart
- org.springframework.transaction.annotation.Transactional
- MqttGateway
- org.springframework.security.core.Authentication
- instant
- store.ts
- codemap.yml
- BedDrawer.tsx
- models.dart
- dependencies
- Ads1232
- Channel
- dataset.py
- PolesPage.tsx
- InfusionController
- V1__init.sql
- sim.py
- PatientController
- post
- WardPage.tsx
- live.ts
- numpy
- .prescribe
- Type
- Pole
- DatabaseUrlEnvironment.java
- AlertController
- google_auth.dart
- dashboard-app/package.json
- google_button.dart
- login_screen.dart
- Views
- compilerOptions
- colors.dart
- infu
- call_nurse_button.dart
- .seedDemo
- .raise
- record.cjs
- ExampleInstrumentedTest.java
- .overview
- notify.dart
- persistence.py
- GoogleButton.tsx
- train.py
- PatientsPage.tsx
- spring
- main.dart
- ApiExceptionHandler.java
- mqtt
- web/vercel.json
- home_screen.dart
- status_card.dart
- application.yml
- alerts
- datasource
- friendly_header.dart
- core.py
- Status
- web_button_web.dart
- .command
- jpa
- analysis_options.yaml
- widget_test.dart
- Status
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

## Communities (107 total, 43 thin omitted)

### Community 0 - "AuthController"
Cohesion: 0.05
Nodes (14): Google, Jwt, SocialAccount, Provider, GOOGLE, SocialAccountRepo, GoogleTokenVerifier, GoogleUser (+6 more)

### Community 1 - "infu_pole.ino"
Cohesion: 0.05
Nodes (46): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+38 more)

### Community 2 - "java.util.List"
Cohesion: 0.07
Nodes (9): Bed, DeviceToken, Room, TelemetrySample, Key, DeviceTokenRepo, RoomRepo, SampleRepo (+1 more)

### Community 3 - "server.ts"
Cohesion: 0.08
Nodes (45): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+37 more)

### Community 4 - "WebSocketConfig.java"
Cohesion: 0.07
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 5 - "WardService"
Cohesion: 0.17
Nodes (20): Alerts, AlertRepo, BedRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo (+12 more)

### Community 6 - "AppProperties"
Cohesion: 0.08
Nodes (7): AppProperties, Device, Push, Pole, DeviceCommandQueue, DeviceKeyService, DeviceController

### Community 7 - "steps"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 8 - "web/package.json"
Cohesion: 0.07
Nodes (40): qrcode, react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react (+32 more)

### Community 9 - "app_state.dart"
Cohesion: 0.05
Nodes (31): api, _apply, AppState, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner (+23 more)

### Community 10 - "steps"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 11 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 13 - "MqttGateway"
Cohesion: 0.09
Nodes (3): Mqtt, EmbeddedBroker, MqttGateway

### Community 14 - "org.springframework.security.core.Authentication"
Cohesion: 0.13
Nodes (4): MeController, TokenReq, BindReq, CreateReq

### Community 15 - "instant"
Cohesion: 0.13
Nodes (5): Alert, Nurse, Role, HEAD, NURSE

### Community 16 - "store.ts"
Cohesion: 0.16
Nodes (16): react-router-dom, ApiError, DEMO, App(), Layout(), NAV, disconnectLive(), Login() (+8 more)

### Community 17 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 18 - "BedDrawer.tsx"
Cohesion: 0.16
Nodes (21): recharts, BedCard(), InfusionPanel(), Probs(), Inf, age(), clock(), COLOR (+13 more)

### Community 19 - "models.dart"
Cohesion: 0.08
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 20 - "dependencies"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 22 - "Ads1232"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 23 - "Channel"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 24 - "dataset.py"
Cohesion: 0.21
Nodes (10): cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 25 - "PolesPage.tsx"
Cohesion: 0.26
Nodes (16): lucide-react, api(), Btn(), Card(), CardTitle(), Empty(), input, PageHeader() (+8 more)

### Community 26 - "InfusionController"
Cohesion: 0.19
Nodes (7): PrescribeReq, InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 27 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 28 - "sim.py"
Cohesion: 0.16
Nodes (6): HttpTransport, inject(), log(), run(), on_connect(), start_control()

### Community 29 - "PatientController"
Cohesion: 0.15
Nodes (5): Infusion, Patient, PatientController, AdmitReq, UpdateReq

### Community 30 - "post"
Cohesion: 0.18
Nodes (17): del(), post(), act(), PrescribeModal(), save(), PRESETS, Field(), Modal() (+9 more)

### Community 31 - "WardPage.tsx"
Cohesion: 0.19
Nodes (14): AdmitModal(), AI_LABEL, AiLine(), AlertItem(), STYLE, BedDrawer(), Pattern(), ago() (+6 more)

### Community 32 - "live.ts"
Cohesion: 0.16
Nodes (11): save(), connectLive(), poll(), refresh(), muteAll(), alarm(), beep(), WardState (+3 more)

### Community 33 - "numpy"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 35 - "Type"
Cohesion: 0.11
Nodes (17): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+9 more)

### Community 39 - "AlertController"
Cohesion: 0.19
Nodes (3): AlertController, AssignReq, SnoozeReq

### Community 40 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 41 - "dashboard-app/package.json"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 42 - "google_button.dart"
Cohesion: 0.14
Nodes (9): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, FriendlyHeader, MedicationInfoCard (+1 more)

### Community 43 - "login_screen.dart"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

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

### Community 51 - "record.cjs"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 54 - "notify.dart"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 55 - "persistence.py"
Cohesion: 0.25
Nodes (3): arr(), cfloat(), main()

### Community 56 - "GoogleButton.tsx"
Cohesion: 0.24
Nodes (7): DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text, Window

### Community 57 - "train.py"
Cohesion: 0.29
Nodes (4): build(), main(), report(), scenario_eval()

### Community 58 - "PatientsPage.tsx"
Cohesion: 0.40
Nodes (6): react, AppQr(), AppDownload(), Info, KINDS, NO_BEDS

### Community 59 - "spring"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 60 - "main.dart"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 63 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 64 - "web/vercel.json"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 66 - "status_card.dart"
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

### Community 70 - "friendly_header.dart"
Cohesion: 0.29
Nodes (4): build, live, onAccount, s

### Community 72 - "Status"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 76 - "jpa"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 77 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 79 - "Status"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 80 - "device"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 81 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **186 isolated node(s):** `GOOGLE`, `buf`, `buf`, `Api`, `base` (+181 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 674 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **43 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `AppProperties`, `AlertController`, `.poleView`, `org.springframework.transaction.annotation.Transactional`, `MqttGateway`, `org.springframework.security.core.Authentication`, `instant`, `.bedView`, `.overview`, `InfusionController`, `PatientController`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **What connects `GOOGLE`, `buf`, `buf` to the rest of the system?**
  _186 weakly-connected nodes found - possible missing edges._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.05403348554033485 - nodes in this community are weakly interconnected._
- **Why does `Alert` connect `instant` to `java.util.List`, `Type`, `WardService`, `AlertController`, `Status`, `.raise`, `.bedView`, `.alert`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05200341005967604 - nodes in this community are weakly interconnected._
- **Why does `InfusionRepo` connect `WardService` to `java.util.List`, `.prescribe`, `.bedView`, `.overview`, `InfusionController`, `PatientController`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `java.util.List` be split into smaller, more focused modules?**
  _Cohesion score 0.06676342525399129 - nodes in this community are weakly interconnected._