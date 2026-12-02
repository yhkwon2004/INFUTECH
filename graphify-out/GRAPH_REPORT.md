# Graph Report - INFUTECH  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1491 nodes · 3337 edges · 94 communities (64 shown, 30 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 198 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `25b23ae2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- infu_pole.ino
- server.ts
- WebSocketConfig.java
- InfusionController
- GoogleTokenVerifierTest.java
- app_state.dart
- api.dart
- org.springframework.transaction.annotation.Transactional
- WardService
- org.springframework.security.core.Authentication
- org.springframework.data.jpa.repository.JpaRepository
- package.json
- WardPage.tsx
- codemap.yml
- models.dart
- pubspec.yaml
- Ads1232
- Infusion
- Channel
- InfusionService
- PatientController
- V1__init.sql
- PolesPage.tsx
- BedDrawer.tsx
- store.ts
- MqttGateway
- .prescribe
- api.ts
- dataset.py
- numpy
- Type
- sim.py
- google_auth.dart
- Pole
- AlertService
- DeviceIngestService
- PoleController
- AppProperties
- MeController
- App.tsx
- compilerOptions
- colors.dart
- google_button.dart
- DeviceKeyService
- .overview
- infu
- home_screen.dart
- SocialAccount
- login_screen.dart
- train.py
- Pole
- dependencies
- DeviceTokenRepo
- live.ts
- call_nurse_button.dart
- DatabaseUrlEnvironment.java
- PatientController.java
- persistence.py
- spring
- main.dart
- CnnModel
- ApiExceptionHandler.java
- mqtt
- friendly_header.dart
- status_card.dart
- application.yml
- alerts
- datasource
- web/vercel.json
- export_c.py
- InfuServerApplication.java
- Status
- Nurse
- web_button_web.dart
- WardRepo
- AlertItem.tsx
- jpa
- analysis_options.yaml
- widget_test.dart
- Ctx
- device
- V3__serverless.sql
- AdmitModal.tsx
- server/vercel.json
- AppState

## God Nodes (most connected - your core abstractions)
1. `WardService` - 40 edges
2. `AppProperties` - 37 edges
3. `AlertService` - 35 edges
4. `InfusionService` - 29 edges
5. `MqttGateway` - 28 edges
6. `AlertRepo` - 27 edges
7. `InfusionRepo` - 27 edges
8. `PatientRepo` - 26 edges
9. `AuthController` - 24 edges
10. `demoApi()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Alert` --inherits--> `AlertView`  [EXTRACTED]
  web/src/demo/server.ts → web/src/types.ts
- `sendEvent()` --references--> `infu_output_t`  [EXTRACTED]
  firmware/infu_pole/infu_pole.ino → firmware/lib/infu_core/infu_core.h
- `run()` --indirect_call--> `fast_forward()`  [INFERRED]
  ml/experiments/persistence.py → ml/infu/model.py
- `Infusion` --references--> `Patient`  [EXTRACTED]
  server/src/main/java/com/infuretro/server/domain/Infusion.java → server/src/main/java/com/infuretro/server/domain/Patient.java
- `Patient` --references--> `Bed`  [EXTRACTED]
  server/src/main/java/com/infuretro/server/domain/Patient.java → server/src/main/java/com/infuretro/server/domain/Bed.java

## Import Cycles
- None detected.

## Communities (94 total, 30 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (46): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+38 more)

### Community 1 - "server.ts"
Cohesion: 0.08
Nodes (44): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+36 more)

### Community 2 - "WebSocketConfig.java"
Cohesion: 0.07
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 3 - "InfusionController"
Cohesion: 0.08
Nodes (22): TelemetrySample, Key, InfusionController, NoteReq, RateReq, Views, AlertView, BedView (+14 more)

### Community 4 - "GoogleTokenVerifierTest.java"
Cohesion: 0.09
Nodes (5): Google, Jwt, GoogleTokenVerifier, GoogleUser, GoogleTokenVerifierTest

### Community 5 - "app_state.dart"
Cohesion: 0.06
Nodes (29): api, _apply, banner, callNurse, cancelPendingGoogle, dismissBanner, dispose, googleEmail (+21 more)

### Community 6 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 7 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.14
Nodes (5): AuthController, GoogleLogin, NurseLogin, PasswordChange, PatientLogin

### Community 8 - "WardService"
Cohesion: 0.10
Nodes (8): Alert, Status, ACKED, OPEN, RESOLVED, AlertRepo, WardService, WardController

### Community 9 - "org.springframework.security.core.Authentication"
Cohesion: 0.14
Nodes (3): AlertController, AssignReq, SnoozeReq

### Community 10 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.14
Nodes (5): Bed, Room, BedRepo, RoomRepo, SampleRepo

### Community 11 - "package.json"
Cohesion: 0.10
Nodes (25): tailwindcss, @tailwindcss/vite, @types/node, @types/react, @types/react-dom, typescript, vite, @vitejs/plugin-react (+17 more)

### Community 12 - "WardPage.tsx"
Cohesion: 0.25
Nodes (19): lucide-react, AdmitModal(), AlertItem(), BedDrawer(), Btn(), Card(), CardTitle(), Empty() (+11 more)

### Community 13 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 14 - "models.dart"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 15 - "pubspec.yaml"
Cohesion: 0.09
Nodes (22): dependencies, flutter, google_sign_in, google_sign_in_web, http, intl, shared_preferences, stomp_dart_client (+14 more)

### Community 17 - "Ads1232"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 19 - "Channel"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 20 - "InfusionService"
Cohesion: 0.32
Nodes (9): InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo, Broadcaster, DemoSeeder, InfusionService (+1 more)

### Community 21 - "PatientController"
Cohesion: 0.14
Nodes (4): Patient, PatientController, AdmitReq, UpdateReq

### Community 22 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 23 - "PolesPage.tsx"
Cohesion: 0.20
Nodes (18): api(), del(), post(), act(), Field(), ago(), PolesPage(), bind() (+10 more)

### Community 24 - "BedDrawer.tsx"
Cohesion: 0.21
Nodes (17): BedCard(), InfusionPanel(), Probs(), Inf, clock(), COLOR, eta(), LABEL (+9 more)

### Community 25 - "store.ts"
Cohesion: 0.13
Nodes (10): muteAll(), AuthState, recount(), SEV, sortAlerts(), WardState, AlertView, BedView (+2 more)

### Community 28 - "api.ts"
Cohesion: 0.16
Nodes (13): ApiError, DEMO, DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text (+5 more)

### Community 29 - "dataset.py"
Cohesion: 0.23
Nodes (9): cases(), main(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event, random_spec() (+1 more)

### Community 30 - "numpy"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 31 - "Type"
Cohesion: 0.11
Nodes (17): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+9 more)

### Community 32 - "sim.py"
Cohesion: 0.18
Nodes (5): HttpTransport, inject(), log(), run(), on_connect()

### Community 34 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 38 - "PoleController"
Cohesion: 0.22
Nodes (4): PoleController, BindReq, BuzzerReq, CreateReq

### Community 39 - "AppProperties"
Cohesion: 0.17
Nodes (6): AppProperties, Alerts, Device, Mqtt, Push, EmbeddedBroker

### Community 41 - "App.tsx"
Cohesion: 0.28
Nodes (11): react, react-router-dom, App(), Layout(), NAV, disconnectLive(), Login(), done() (+3 more)

### Community 42 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 43 - "colors.dart"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 44 - "google_button.dart"
Cohesion: 0.15
Nodes (8): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, MedicationInfoCard, StatusCard

### Community 46 - ".overview"
Cohesion: 0.18
Nodes (3): NurseController, NurseView, Workload

### Community 47 - "infu"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 48 - "home_screen.dart"
Cohesion: 0.18
Nodes (3): build, _build, showAccountSheet

### Community 49 - "SocialAccount"
Cohesion: 0.28
Nodes (4): SocialAccount, Provider, GOOGLE, SocialAccountRepo

### Community 50 - "login_screen.dart"
Cohesion: 0.18
Nodes (11): build, _build, _busy, createState, _err, LoginScreen, _LoginScreenState, _phone (+3 more)

### Community 51 - "train.py"
Cohesion: 0.26
Nodes (5): build(), make_sequence(), main(), report(), scenario_eval()

### Community 55 - "dependencies"
Cohesion: 0.17
Nodes (12): react-dom, recharts, @stomp/stompjs, zustand, dependencies, lucide-react@^0.460.0, react@^19.0.0, react-dom@^19.0.0 (+4 more)

### Community 56 - "DeviceTokenRepo"
Cohesion: 0.30
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 57 - "live.ts"
Cohesion: 0.30
Nodes (9): save(), PrescribeModal(), save(), startDemo(), connectLive(), poll(), refresh(), alarm() (+1 more)

### Community 58 - "call_nurse_button.dart"
Cohesion: 0.20
Nodes (7): build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState, _press

### Community 62 - "spring"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 63 - "main.dart"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 66 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 67 - "friendly_header.dart"
Cohesion: 0.25
Nodes (5): build, FriendlyHeader, live, onAccount, s

### Community 68 - "status_card.dart"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 69 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 70 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 71 - "datasource"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 72 - "web/vercel.json"
Cohesion: 0.25
Nodes (7): buildCommand, framework, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 73 - "export_c.py"
Cohesion: 0.38
Nodes (3): arr(), cfloat(), main()

### Community 75 - "Status"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 76 - "Nurse"
Cohesion: 0.33
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 79 - "AlertItem.tsx"
Cohesion: 0.47
Nodes (4): AI_LABEL, AiLine(), STYLE, Pattern()

### Community 80 - "jpa"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 81 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 84 - "device"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 85 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

### Community 86 - "AdmitModal.tsx"
Cohesion: 0.50
Nodes (3): NO_BEDS, NurseView, PatientView

## Knowledge Gaps
- **178 isolated node(s):** `buf`, `buf`, `GRAPHIFY_BACKEND`, `GRAPHIFY_QUERY_LOG_DISABLE`, `active` (+173 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 566 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **30 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `instant`, `InfusionController`, `org.springframework.transaction.annotation.Transactional`, `MeController`, `org.springframework.security.core.Authentication`, `org.springframework.data.jpa.repository.JpaRepository`, `WardRepo`, `.overview`, `InfusionController.java`, `Infusion`, `InfusionService`, `PatientController`, `MqttGateway`, `PatientController.java`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **What connects `buf`, `buf`, `GRAPHIFY_BACKEND` to the rest of the system?**
  _178 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.053555750658472345 - nodes in this community are weakly interconnected._
- **Why does `AppProperties` connect `AppProperties` to `CnnModel`, `WebSocketConfig.java`, `GoogleTokenVerifierTest.java`, `DeviceKeyService`, `InfusionController.java`, `InfusionService`, `JwtService.java`, `MqttGateway.java`, `MqttGateway`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0784313725490196 - nodes in this community are weakly interconnected._
- **Should `WebSocketConfig.java` be split into smaller, more focused modules?**
  _Cohesion score 0.0666049953746531 - nodes in this community are weakly interconnected._
- **Should `InfusionController` be split into smaller, more focused modules?**
  _Cohesion score 0.0797979797979798 - nodes in this community are weakly interconnected._