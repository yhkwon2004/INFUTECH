# Graph Report - infutech  (2026-12-16)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1554 nodes · 3439 edges · 85 communities (62 shown, 23 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 198 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fa3c450a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AuthController
- infu_pole.ino
- InfusionController.java
- server.ts
- MqttGateway
- WardService
- WebSocketConfig.java
- org.springframework.data.jpa.repository.JpaRepository
- app_state.dart
- api.dart
- org.springframework.security.core.Authentication
- .bedView
- package.json
- store.ts
- live.ts
- BedDrawer.tsx
- models.dart
- Channel
- pubspec.yaml
- Ads1232
- dataset.py
- .prescribe
- V1__init.sql
- codemap.yml
- InfusionController
- PatientsPage.tsx
- Pole
- .onEvent
- sim.py
- numpy
- Alert
- google_auth.dart
- App.tsx
- instant
- login_screen.dart
- TelemetrySample
- Views
- compilerOptions
- colors.dart
- google_button.dart
- call_nurse_button.dart
- .raise
- AlertService
- lucide-react
- Patient
- org.springframework.transaction.annotation.Transactional
- Infusion
- PoleController
- main.dart
- train.py
- ApiExceptionHandler.java
- home_screen.dart
- friendly_header.dart
- application.yml
- alerts
- mqtt
- PolesPage.tsx
- status_card.dart
- core.py
- InfuServerApplication.java
- vercel.json
- web_button_web.dart
- AuthController.java
- analysis_options.yaml
- widget_test.dart
- jpa
- google
- SocialAccount
- AlertItem.tsx
- build.gradle
- settings.gradle
- .stats
- BagPhysics
- String?
- V3__serverless.sql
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

## Communities (85 total, 23 thin omitted)

### Community 0 - "AuthController"
Cohesion: 0.06
Nodes (14): Google, Jwt, SocialAccount, Provider, GOOGLE, SocialAccountRepo, GoogleTokenVerifier, GoogleUser (+6 more)

### Community 1 - "infu_pole.ino"
Cohesion: 0.05
Nodes (46): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+38 more)

### Community 2 - "InfusionController.java"
Cohesion: 0.06
Nodes (24): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+16 more)

### Community 3 - "server.ts"
Cohesion: 0.08
Nodes (45): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+37 more)

### Community 4 - "MqttGateway"
Cohesion: 0.07
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 5 - "WardService"
Cohesion: 0.07
Nodes (5): Infusion, Patient, PatientController, AdmitReq, UpdateReq

### Community 6 - "WebSocketConfig.java"
Cohesion: 0.07
Nodes (40): qrcode, react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react (+32 more)

### Community 7 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.05
Nodes (31): api, _apply, AppState, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner (+23 more)

### Community 8 - "app_state.dart"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 9 - "api.dart"
Cohesion: 0.10
Nodes (26): save(), save(), Inf, connectLive(), poll(), refresh(), alarm(), beep() (+18 more)

### Community 10 - "org.springframework.security.core.Authentication"
Cohesion: 0.15
Nodes (13): AlertRepo, BedRepo, InfusionRepo, PatientRepo, PoleRepo, RecordRepo, Broadcaster, RuleEngine (+5 more)

### Community 11 - ".bedView"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 13 - "store.ts"
Cohesion: 0.13
Nodes (4): InfusionRecord, InfusionService, PrescribeReq, ApiExceptionHandler

### Community 14 - "live.ts"
Cohesion: 0.12
Nodes (4): Bed, Pole, Room, RoomRepo

### Community 15 - "BedDrawer.tsx"
Cohesion: 0.15
Nodes (18): lucide-react, react, ApiError, DEMO, DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL (+10 more)

### Community 16 - "models.dart"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 17 - "Channel"
Cohesion: 0.08
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 18 - "pubspec.yaml"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 19 - "Ads1232"
Cohesion: 0.24
Nodes (17): AdmitModal(), BedCard(), BedDrawer(), InfusionPanel(), Probs(), PrescribeModal(), Btn(), Modal() (+9 more)

### Community 20 - "dataset.py"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 21 - ".prescribe"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 22 - "V1__init.sql"
Cohesion: 0.21
Nodes (10): cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 23 - "codemap.yml"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 25 - "PatientsPage.tsx"
Cohesion: 0.16
Nodes (6): HttpTransport, inject(), log(), run(), on_connect(), start_control()

### Community 26 - "Pole"
Cohesion: 0.21
Nodes (6): InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 28 - "sim.py"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 30 - "Alert"
Cohesion: 0.20
Nodes (13): react-router-dom, App(), AppQr(), Layout(), NAV, disconnectLive(), AppDownload(), Info (+5 more)

### Community 34 - "instant"
Cohesion: 0.18
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 35 - "login_screen.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 36 - "TelemetrySample"
Cohesion: 0.20
Nodes (5): AppProperties, Device, Push, DeviceKeyService, DeviceController

### Community 37 - "Views"
Cohesion: 0.28
Nodes (13): recharts, Card(), CardTitle(), Empty(), PageHeader(), AlertsPage(), FILTERS, Stats (+5 more)

### Community 38 - "compilerOptions"
Cohesion: 0.23
Nodes (3): Alerts, Alert, AlertService

### Community 39 - "colors.dart"
Cohesion: 0.22
Nodes (14): api(), del(), post(), act(), PolesPage(), bind(), create(), issue() (+6 more)

### Community 40 - "google_button.dart"
Cohesion: 0.14
Nodes (9): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, FriendlyHeader, MedicationInfoCard (+1 more)

### Community 41 - "call_nurse_button.dart"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 42 - ".raise"
Cohesion: 0.17
Nodes (3): TelemetrySample, Key, SampleRepo

### Community 43 - "AlertService"
Cohesion: 0.22
Nodes (14): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+6 more)

### Community 44 - "lucide-react"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 45 - "Patient"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 46 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 47 - "Infusion"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 49 - "PoleController"
Cohesion: 0.17
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 51 - "train.py"
Cohesion: 0.29
Nodes (3): AlertController, AssignReq, SnoozeReq

### Community 52 - "ApiExceptionHandler.java"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 54 - "home_screen.dart"
Cohesion: 0.25
Nodes (3): arr(), cfloat(), main()

### Community 55 - "friendly_header.dart"
Cohesion: 0.16
Nodes (10): Status, ACKED, OPEN, RESOLVED, Status, COMPLETED, PAUSED, PRESCRIBED (+2 more)

### Community 56 - "application.yml"
Cohesion: 0.29
Nodes (4): build(), main(), report(), scenario_eval()

### Community 57 - "alerts"
Cohesion: 0.27
Nodes (5): Nurse, Role, HEAD, NURSE, NurseRepo

### Community 58 - "mqtt"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 59 - "PolesPage.tsx"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 62 - "InfuServerApplication.java"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 63 - "vercel.json"
Cohesion: 0.33
Nodes (6): AI_LABEL, AiLine(), AlertItem(), STYLE, Pattern(), ago()

### Community 64 - "web_button_web.dart"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 66 - "analysis_options.yaml"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 67 - "widget_test.dart"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 68 - "jpa"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 69 - "google"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 70 - "SocialAccount"
Cohesion: 0.29
Nodes (4): build, live, onAccount, s

### Community 74 - "settings.gradle"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 75 - ".stats"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 77 - "String?"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 78 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **186 isolated node(s):** `GOOGLE`, `buf`, `buf`, `Api`, `base` (+181 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 620 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `org.springframework.security.core.Authentication` to `instant`, `InfusionController.java`, `WardService`, `package.json`, `main.dart`, `train.py`, `alerts`, `Pole`, `.onEvent`, `numpy`, `.overview`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **What connects `GOOGLE`, `buf`, `buf` to the rest of the system?**
  _186 weakly-connected nodes found - possible missing edges._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.05712050078247261 - nodes in this community are weakly interconnected._
- **Why does `InfusionRepo` connect `org.springframework.security.core.Authentication` to `instant`, `WardService`, `package.json`, `store.ts`, `live.ts`, `main.dart`, `InfusionController`, `Pole`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05200341005967604 - nodes in this community are weakly interconnected._
- **Why does `CnnModel` connect `status_card.dart` to `InfusionController`, `org.springframework.security.core.Authentication`, `PatientStatus`, `package.json`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `InfusionController.java` be split into smaller, more focused modules?**
  _Cohesion score 0.05660377358490566 - nodes in this community are weakly interconnected._