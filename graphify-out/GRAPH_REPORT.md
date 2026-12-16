# Graph Report - infutech  (2026-12-16)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1661 nodes · 3569 edges · 115 communities (66 shown, 49 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 198 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e76a100b`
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
- V1__init.sql
- codemap.yml
- InfusionController
- PatientsPage.tsx
- Pole
- .onEvent
- sim.py
- numpy
- Alert
- .overview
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
- spring
- PoleController
- main.dart
- train.py
- ApiExceptionHandler.java
- infu
- home_screen.dart
- friendly_header.dart
- application.yml
- alerts
- mqtt
- status_card.dart
- core.py
- InfuServerApplication.java
- vercel.json
- web_button_web.dart
- AuthController.java
- widget_test.dart
- google
- SocialAccount
- AlertItem.tsx
- PatientStatus
- build.gradle
- settings.gradle
- .stats
- BagPhysics
- String?
- V3__serverless.sql
- server/vercel.json
- PatientStatus
- String?
- build.gradle
- settings.gradle
- V4__device_key.sql
- com.getcapacitor.BridgeActivity
- server/vercel.json
- app/build.gradle
- capacitor.build.gradle
- android/build.gradle
- capacitor.settings.gradle
- android/settings.gradle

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

## Communities (115 total, 49 thin omitted)

### Community 0 - "AuthController"
Cohesion: 0.05
Nodes (46): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+38 more)

### Community 1 - "infu_pole.ino"
Cohesion: 0.07
Nodes (12): SocialAccount, Provider, GOOGLE, SocialAccountRepo, GoogleTokenVerifier, GoogleUser, AuthController, GoogleLogin (+4 more)

### Community 2 - "InfusionController.java"
Cohesion: 0.08
Nodes (45): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+37 more)

### Community 3 - "server.ts"
Cohesion: 0.07
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 4 - "MqttGateway"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 5 - "WardService"
Cohesion: 0.07
Nodes (40): qrcode, react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react (+32 more)

### Community 6 - "WebSocketConfig.java"
Cohesion: 0.05
Nodes (31): api, _apply, AppState, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner (+23 more)

### Community 7 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 8 - "app_state.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 9 - "api.dart"
Cohesion: 0.12
Nodes (25): react, react-router-dom, App(), AppQr(), Layout(), NAV, PcCard(), disconnectLive() (+17 more)

### Community 10 - "org.springframework.security.core.Authentication"
Cohesion: 0.16
Nodes (12): Alerts, MqttGateway, PatientRepo, PoleRepo, RecordRepo, AlertService, Broadcaster, DeviceIngestService (+4 more)

### Community 12 - "package.json"
Cohesion: 0.12
Nodes (6): Bed, Pole, Room, BedRepo, RoomRepo, SampleRepo

### Community 13 - "store.ts"
Cohesion: 0.14
Nodes (21): api(), ApiError, del(), DEMO, post(), act(), DemoChooser(), GoogleBrandButton() (+13 more)

### Community 14 - "live.ts"
Cohesion: 0.12
Nodes (16): save(), connectLive(), poll(), refresh(), muteAll(), alarm(), beep(), AuthState (+8 more)

### Community 15 - "BedDrawer.tsx"
Cohesion: 0.18
Nodes (20): lucide-react, recharts, AI_LABEL, AiLine(), AlertItem(), STYLE, BedCard(), Pattern() (+12 more)

### Community 16 - "models.dart"
Cohesion: 0.21
Nodes (20): AdmitModal(), BedDrawer(), InfusionPanel(), Probs(), PrescribeModal(), PRESETS, Btn(), Field() (+12 more)

### Community 17 - "Channel"
Cohesion: 0.17
Nodes (7): Infusion, AlertRepo, InfusionRepo, NurseRepo, WardService, NurseController, WardController

### Community 18 - "pubspec.yaml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 19 - "Ads1232"
Cohesion: 0.08
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 20 - "dataset.py"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 22 - "V1__init.sql"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 23 - "codemap.yml"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 24 - "InfusionController"
Cohesion: 0.18
Nodes (7): PrescribeReq, InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 25 - "PatientsPage.tsx"
Cohesion: 0.21
Nodes (10): cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 26 - "Pole"
Cohesion: 0.16
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 27 - ".onEvent"
Cohesion: 0.17
Nodes (3): BindReq, CreateReq, PoleView

### Community 29 - "numpy"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 31 - ".overview"
Cohesion: 0.16
Nodes (6): HttpTransport, inject(), log(), run(), on_connect(), start_control()

### Community 32 - "google_auth.dart"
Cohesion: 0.14
Nodes (5): AppProperties, Device, Google, Jwt, Push

### Community 33 - "App.tsx"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 35 - "login_screen.dart"
Cohesion: 0.11
Nodes (17): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+9 more)

### Community 37 - "Views"
Cohesion: 0.18
Nodes (4): Patient, PatientController, AdmitReq, UpdateReq

### Community 38 - "compilerOptions"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 39 - "colors.dart"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 40 - "google_button.dart"
Cohesion: 0.14
Nodes (9): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, FriendlyHeader, MedicationInfoCard (+1 more)

### Community 41 - "call_nurse_button.dart"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 42 - ".raise"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 43 - "AlertService"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 44 - "lucide-react"
Cohesion: 0.20
Nodes (4): AlertController, AssignReq, SnoozeReq, AlertView

### Community 45 - "Patient"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 46 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.22
Nodes (11): Inf, Row, NO_BEDS, Counts, InfusionView, NurseView, PatientView, PoleView (+3 more)

### Community 47 - "Infusion"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 48 - "spring"
Cohesion: 0.29
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 50 - "main.dart"
Cohesion: 0.26
Nodes (3): MeController, TokenReq, PatientStatus

### Community 51 - "train.py"
Cohesion: 0.21
Nodes (12): Views, BedView, Color, EMPTY, GRAY, GREEN, ORANGE, RED (+4 more)

### Community 55 - "friendly_header.dart"
Cohesion: 0.17
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 57 - "alerts"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 61 - "core.py"
Cohesion: 0.25
Nodes (3): arr(), cfloat(), main()

### Community 62 - "InfuServerApplication.java"
Cohesion: 0.29
Nodes (4): build(), main(), report(), scenario_eval()

### Community 63 - "vercel.json"
Cohesion: 0.22
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 64 - "web_button_web.dart"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 65 - "AuthController.java"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 69 - "google"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 70 - "SocialAccount"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 72 - "PatientStatus"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 75 - ".stats"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 76 - "BagPhysics"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 77 - "String?"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 78 - "V3__serverless.sql"
Cohesion: 0.29
Nodes (4): build, live, onAccount, s

### Community 80 - "PatientStatus"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 83 - "settings.gradle"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 84 - "V4__device_key.sql"
Cohesion: 0.70
Nodes (5): PolesPage(), bind(), create(), issue(), load()

### Community 85 - "com.getcapacitor.BridgeActivity"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 87 - "app/build.gradle"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 88 - "capacitor.build.gradle"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 89 - "android/build.gradle"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **186 isolated node(s):** `buf`, `buf`, `GOOGLE`, `GRAPHIFY_BACKEND`, `GRAPHIFY_QUERY_LOG_DISABLE` (+181 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 675 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **49 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `Channel` to `Views`, `org.springframework.security.core.Authentication`, `.bedView`, `package.json`, `lucide-react`, `PoleController`, `main.dart`, `.prescribe`, `InfusionController`, `Pole`, `Alert`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **What connects `buf`, `buf`, `GOOGLE` to the rest of the system?**
  _186 weakly-connected nodes found - possible missing edges._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.05200341005967604 - nodes in this community are weakly interconnected._
- **Why does `InfusionRepo` connect `Channel` to `Views`, `org.springframework.security.core.Authentication`, `package.json`, `InfusionController`, `Pole`, `sim.py`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.07481005260081823 - nodes in this community are weakly interconnected._
- **Why does `Infusion` connect `Channel` to `Views`, `.bedView`, `package.json`, `PatientStatus`, `.prescribe`, `InfusionController`, `Pole`, `sim.py`, `Alert`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `InfusionController.java` be split into smaller, more focused modules?**
  _Cohesion score 0.07767722473604827 - nodes in this community are weakly interconnected._