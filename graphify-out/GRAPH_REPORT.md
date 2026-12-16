# Graph Report - INFUTECH  (2026-12-16)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1656 nodes · 3565 edges · 113 communities (68 shown, 45 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 206 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6db3a75b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- infu_pole.ino
- server.ts
- WebSocketConfig.java
- steps
- GoogleTokenVerifierTest.java
- WardService
- web/package.json
- app_state.dart
- steps
- App.tsx
- api.dart
- MqttGateway
- AppProperties
- WardPage.tsx
- store.ts
- java.util.List
- BedDrawer.tsx
- codemap.yml
- models.dart
- dependencies
- Pole
- instant
- Ads1232
- Channel
- org.springframework.security.core.Authentication
- .prescribe
- dataset.py
- InfusionController
- V1__init.sql
- sim.py
- .of
- numpy
- Type
- org.springframework.transaction.annotation.Transactional
- Pole
- DatabaseUrlEnvironment.java
- AlertController
- google_auth.dart
- dashboard-app/package.json
- post
- google_button.dart
- login_screen.dart
- DemoSeeder
- types.ts
- compilerOptions
- colors.dart
- SocialAccount
- Views
- infu
- PcCard.tsx
- call_nurse_button.dart
- PatientController
- record.cjs
- ExampleInstrumentedTest.java
- AuthController.java
- Infusion
- notify.dart
- TelemetrySample
- persistence.py
- train.py
- ApiExceptionHandler.java
- DeviceToken
- spring
- main.dart
- mqtt
- web/vercel.json
- home_screen.dart
- status_card.dart
- Nurse
- Ctx
- application.yml
- alerts
- datasource
- friendly_header.dart
- core.py
- .raise
- web_button_web.dart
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
- `Infusion` --references--> `Patient`  [EXTRACTED]
  server/src/main/java/com/infuretro/server/domain/Infusion.java → server/src/main/java/com/infuretro/server/domain/Patient.java

## Import Cycles
- None detected.

## Communities (113 total, 45 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (46): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+38 more)

### Community 1 - "server.ts"
Cohesion: 0.08
Nodes (45): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+37 more)

### Community 2 - "WebSocketConfig.java"
Cohesion: 0.07
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 3 - "steps"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 4 - "GoogleTokenVerifierTest.java"
Cohesion: 0.09
Nodes (5): Google, Jwt, GoogleTokenVerifier, GoogleUser, GoogleTokenVerifierTest

### Community 5 - "WardService"
Cohesion: 0.17
Nodes (17): Alerts, AlertRepo, BedRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo (+9 more)

### Community 6 - "web/package.json"
Cohesion: 0.07
Nodes (40): qrcode, react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react (+32 more)

### Community 7 - "app_state.dart"
Cohesion: 0.05
Nodes (31): api, _apply, AppState, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner (+23 more)

### Community 8 - "steps"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 9 - "App.tsx"
Cohesion: 0.11
Nodes (26): react, react-router-dom, ApiError, DEMO, App(), AppQr(), DemoChooser(), GoogleBrandButton() (+18 more)

### Community 10 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 11 - "MqttGateway"
Cohesion: 0.09
Nodes (3): Mqtt, EmbeddedBroker, MqttGateway

### Community 12 - "AppProperties"
Cohesion: 0.14
Nodes (7): AppProperties, Device, Push, CnnModel, DeviceCommandQueue, DeviceIngestService, DeviceController

### Community 13 - "WardPage.tsx"
Cohesion: 0.19
Nodes (21): lucide-react, recharts, AI_LABEL, AiLine(), AlertItem(), STYLE, BedCard(), Pattern() (+13 more)

### Community 14 - "store.ts"
Cohesion: 0.12
Nodes (16): save(), save(), connectLive(), poll(), refresh(), alarm(), beep(), AuthState (+8 more)

### Community 15 - "java.util.List"
Cohesion: 0.14
Nodes (3): Bed, Room, RoomRepo

### Community 16 - "BedDrawer.tsx"
Cohesion: 0.22
Nodes (19): AdmitModal(), BedDrawer(), InfusionPanel(), Probs(), PrescribeModal(), PRESETS, Btn(), Field() (+11 more)

### Community 17 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 18 - "models.dart"
Cohesion: 0.08
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 19 - "dependencies"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 20 - "Pole"
Cohesion: 0.12
Nodes (4): Pole, DeviceTokenRepo, DeviceKeyService, PushService

### Community 23 - "Ads1232"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 25 - "Channel"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 26 - "org.springframework.security.core.Authentication"
Cohesion: 0.16
Nodes (4): MeController, TokenReq, BindReq, CreateReq

### Community 28 - "dataset.py"
Cohesion: 0.21
Nodes (10): cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 29 - "InfusionController"
Cohesion: 0.19
Nodes (7): PrescribeReq, InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 30 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 31 - "sim.py"
Cohesion: 0.16
Nodes (6): HttpTransport, inject(), log(), run(), on_connect(), start_control()

### Community 33 - "numpy"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 34 - "Type"
Cohesion: 0.11
Nodes (17): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+9 more)

### Community 35 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.24
Nodes (5): AuthController, GoogleLogin, NurseLogin, PasswordChange, PatientLogin

### Community 38 - "AlertController"
Cohesion: 0.21
Nodes (4): AlertController, AssignReq, SnoozeReq, AlertView

### Community 39 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 41 - "dashboard-app/package.json"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 42 - "post"
Cohesion: 0.22
Nodes (14): api(), del(), post(), act(), PolesPage(), bind(), create(), issue() (+6 more)

### Community 43 - "google_button.dart"
Cohesion: 0.14
Nodes (9): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, FriendlyHeader, MedicationInfoCard (+1 more)

### Community 44 - "login_screen.dart"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 45 - "DemoSeeder"
Cohesion: 0.21
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 46 - "types.ts"
Cohesion: 0.20
Nodes (12): Inf, Row, NO_BEDS, Color, Counts, InfusionView, NurseView, PatientView (+4 more)

### Community 47 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 48 - "colors.dart"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 49 - "SocialAccount"
Cohesion: 0.27
Nodes (4): SocialAccount, Provider, GOOGLE, SocialAccountRepo

### Community 50 - "Views"
Cohesion: 0.22
Nodes (13): Views, BedView, Color, EMPTY, GRAY, GREEN, ORANGE, RED (+5 more)

### Community 51 - "infu"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 52 - "PcCard.tsx"
Cohesion: 0.27
Nodes (10): PcCard(), askNotify(), emit(), installed(), InstallEvent, NATIVE_APP, notifyState(), promptInstall() (+2 more)

### Community 53 - "call_nurse_button.dart"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 54 - "PatientController"
Cohesion: 0.24
Nodes (3): PatientController, AdmitReq, UpdateReq

### Community 55 - "record.cjs"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 58 - "Infusion"
Cohesion: 0.17
Nodes (7): Infusion, Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 59 - "notify.dart"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 60 - "TelemetrySample"
Cohesion: 0.24
Nodes (3): TelemetrySample, Key, SampleRepo

### Community 61 - "persistence.py"
Cohesion: 0.25
Nodes (3): arr(), cfloat(), main()

### Community 62 - "train.py"
Cohesion: 0.29
Nodes (4): build(), main(), report(), scenario_eval()

### Community 65 - "spring"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 66 - "main.dart"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 68 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 69 - "web/vercel.json"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 71 - "status_card.dart"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 72 - "Nurse"
Cohesion: 0.29
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 74 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 75 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 76 - "datasource"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 77 - "friendly_header.dart"
Cohesion: 0.29
Nodes (4): build, live, onAccount, s

### Community 82 - "jpa"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 83 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 85 - "Status"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 86 - "device"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 87 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **186 isolated node(s):** `buf`, `buf`, `Api`, `base`, `body` (+181 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 677 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **45 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `.of`, `org.springframework.transaction.annotation.Transactional`, `AlertController`, `MqttGateway`, `DemoSeeder`, `.poleView`, `Pole`, `InfusionController.java`, `instant`, `PatientController`, `.bedView`, `AuthController.java`, `org.springframework.security.core.Authentication`, `InfusionController`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **What connects `buf`, `buf`, `Api` to the rest of the system?**
  _186 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05200341005967604 - nodes in this community are weakly interconnected._
- **Why does `Infusion` connect `Infusion` to `.of`, `WardService`, `DemoSeeder`, `java.util.List`, `InfusionController.java`, `PatientController`, `instant`, `.bedView`, `.prescribe`, `InfusionController`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07767722473604827 - nodes in this community are weakly interconnected._
- **Why does `Alert` connect `instant` to `DeviceToken`, `.of`, `Type`, `.alert`, `WardService`, `AlertController`, `java.util.List`, `.raise`, `Status`, `.bedView`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `WebSocketConfig.java` be split into smaller, more focused modules?**
  _Cohesion score 0.06570048309178744 - nodes in this community are weakly interconnected._