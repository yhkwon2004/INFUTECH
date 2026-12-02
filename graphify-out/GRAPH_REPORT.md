# Graph Report - INFUTECH  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1490 nodes · 3336 edges · 89 communities (62 shown, 27 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 198 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b288efac`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AlertService
- infu_pole.ino
- InfusionService
- server.ts
- WebSocketConfig.java
- package.json
- app_state.dart
- api.dart
- PatientController
- WardService
- org.springframework.data.jpa.repository.JpaRepository
- AuthController
- store.ts
- codemap.yml
- WardPage.tsx
- models.dart
- pubspec.yaml
- Ads1232
- Channel
- BedDrawer.tsx
- PoleController
- api.ts
- V1__init.sql
- dataset.py
- numpy
- AppProperties
- sim.py
- Infusion
- google_auth.dart
- Pole
- AlertRepo
- Nurse
- GoogleTokenVerifier
- DemoSeeder
- PolesPage.tsx
- post
- compilerOptions
- colors.dart
- google_button.dart
- App.tsx
- home_screen.dart
- Pole
- SocialAccount
- MqttGateway
- AlertController
- infu
- login_screen.dart
- train.py
- DatabaseUrlEnvironment.java
- EmbeddedBroker.java
- MeController
- call_nurse_button.dart
- JwtService.java
- .verify
- .bind
- persistence.py
- ApiExceptionHandler.java
- spring
- main.dart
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
- AlertItem.tsx
- web_button_web.dart
- flyway
- analysis_options.yaml
- widget_test.dart
- device
- V3__serverless.sql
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
- `unlink()` --calls--> `del()`  [EXTRACTED]
  web/src/pages/SettingsPage.tsx → web/src/api.ts
- `Infusion` --references--> `Patient`  [EXTRACTED]
  server/src/main/java/com/infuretro/server/domain/Infusion.java → server/src/main/java/com/infuretro/server/domain/Patient.java

## Import Cycles
- None detected.

## Communities (89 total, 27 thin omitted)

### Community 0 - "AlertService"
Cohesion: 0.05
Nodes (25): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+17 more)

### Community 1 - "infu_pole.ino"
Cohesion: 0.05
Nodes (46): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+38 more)

### Community 2 - "InfusionService"
Cohesion: 0.06
Nodes (23): InfusionRecord, TelemetrySample, Key, InfusionService, PrescribeReq, InfusionController, NoteReq, RateReq (+15 more)

### Community 3 - "server.ts"
Cohesion: 0.08
Nodes (45): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+37 more)

### Community 4 - "WebSocketConfig.java"
Cohesion: 0.07
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 5 - "package.json"
Cohesion: 0.07
Nodes (36): react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/react, @types/react-dom, typescript (+28 more)

### Community 6 - "app_state.dart"
Cohesion: 0.06
Nodes (29): api, _apply, banner, callNurse, cancelPendingGoogle, dismissBanner, dispose, googleEmail (+21 more)

### Community 7 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 8 - "PatientController"
Cohesion: 0.10
Nodes (5): Patient, PatientController, AdmitReq, UpdateReq, PatientView

### Community 9 - "WardService"
Cohesion: 0.21
Nodes (9): InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo, Broadcaster, RuleEngine, WardService (+1 more)

### Community 10 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.13
Nodes (5): Bed, Room, BedRepo, RoomRepo, SampleRepo

### Community 11 - "AuthController"
Cohesion: 0.15
Nodes (5): AuthController, GoogleLogin, NurseLogin, PasswordChange, PatientLogin

### Community 12 - "store.ts"
Cohesion: 0.13
Nodes (15): save(), connectLive(), poll(), refresh(), alarm(), beep(), AuthState, recount() (+7 more)

### Community 13 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 14 - "WardPage.tsx"
Cohesion: 0.22
Nodes (19): recharts, AdmitModal(), AlertItem(), BedDrawer(), Card(), CardTitle(), Empty(), PageHeader() (+11 more)

### Community 15 - "models.dart"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 16 - "pubspec.yaml"
Cohesion: 0.09
Nodes (22): dependencies, flutter, google_sign_in, google_sign_in_web, http, intl, shared_preferences, stomp_dart_client (+14 more)

### Community 17 - "Ads1232"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 18 - "Channel"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 19 - "BedDrawer.tsx"
Cohesion: 0.19
Nodes (18): BedCard(), InfusionPanel(), Probs(), Inf, clock(), COLOR, eta(), LABEL (+10 more)

### Community 20 - "PoleController"
Cohesion: 0.22
Nodes (3): DeviceKeyService, DeviceController, PoleController

### Community 21 - "api.ts"
Cohesion: 0.18
Nodes (14): lucide-react, api(), ApiError, del(), DEMO, DemoChooser(), GoogleBrandButton(), GoogleButton() (+6 more)

### Community 22 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 24 - "dataset.py"
Cohesion: 0.23
Nodes (9): cases(), main(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event, random_spec() (+1 more)

### Community 25 - "numpy"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 26 - "AppProperties"
Cohesion: 0.19
Nodes (5): AppProperties, Alerts, Device, Push, DeviceCommandQueue

### Community 28 - "sim.py"
Cohesion: 0.18
Nodes (5): HttpTransport, inject(), log(), run(), on_connect()

### Community 31 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 33 - "AlertRepo"
Cohesion: 0.17
Nodes (6): Alert, Status, ACKED, OPEN, RESOLVED, AlertRepo

### Community 34 - "Nurse"
Cohesion: 0.14
Nodes (7): Nurse, Role, HEAD, NURSE, NurseController, NurseView, Workload

### Community 35 - "GoogleTokenVerifier"
Cohesion: 0.21
Nodes (3): Google, GoogleTokenVerifier, GoogleUser

### Community 36 - "DemoSeeder"
Cohesion: 0.21
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 37 - "PolesPage.tsx"
Cohesion: 0.32
Nodes (10): react, PrescribeModal(), PRESETS, Btn(), Field(), input, Modal(), Row (+2 more)

### Community 38 - "post"
Cohesion: 0.20
Nodes (13): post(), act(), save(), PolesPage(), bind(), create(), issue(), load() (+5 more)

### Community 39 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 40 - "colors.dart"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 41 - "google_button.dart"
Cohesion: 0.15
Nodes (8): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, MedicationInfoCard, StatusCard

### Community 42 - "App.tsx"
Cohesion: 0.29
Nodes (10): react-router-dom, App(), Layout(), NAV, disconnectLive(), Login(), done(), onGoogle() (+2 more)

### Community 43 - "home_screen.dart"
Cohesion: 0.18
Nodes (3): build, _build, showAccountSheet

### Community 45 - "SocialAccount"
Cohesion: 0.28
Nodes (4): SocialAccount, Provider, GOOGLE, SocialAccountRepo

### Community 47 - "AlertController"
Cohesion: 0.28
Nodes (4): AlertController, AssignReq, SnoozeReq, AlertView

### Community 48 - "infu"
Cohesion: 0.15
Nodes (13): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+5 more)

### Community 49 - "login_screen.dart"
Cohesion: 0.18
Nodes (11): build, _build, _busy, createState, _err, LoginScreen, _LoginScreenState, _phone (+3 more)

### Community 50 - "train.py"
Cohesion: 0.26
Nodes (5): build(), make_sequence(), main(), report(), scenario_eval()

### Community 55 - "call_nurse_button.dart"
Cohesion: 0.20
Nodes (7): build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState, _press

### Community 58 - ".bind"
Cohesion: 0.22
Nodes (3): BindReq, BuzzerReq, CreateReq

### Community 62 - "spring"
Cohesion: 0.20
Nodes (10): default-property-inclusion, serialization.write-dates-as-timestamps, hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, spring, application.name (+2 more)

### Community 63 - "main.dart"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 64 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 65 - "friendly_header.dart"
Cohesion: 0.25
Nodes (5): build, FriendlyHeader, live, onAccount, s

### Community 66 - "status_card.dart"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 68 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 69 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 70 - "datasource"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 71 - "web/vercel.json"
Cohesion: 0.25
Nodes (7): buildCommand, framework, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 72 - "export_c.py"
Cohesion: 0.38
Nodes (3): arr(), cfloat(), main()

### Community 74 - "Status"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 75 - "AlertItem.tsx"
Cohesion: 0.38
Nodes (5): AI_LABEL, AiLine(), STYLE, Pattern(), ago()

### Community 77 - "flyway"
Cohesion: 0.40
Nodes (5): create-schemas, default-schema, enabled, schemas, flyway

### Community 78 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 80 - "device"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 81 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **178 isolated node(s):** `EMERGENCY`, `INFO`, `WARNING`, `BAG_CHANGED`, `BATTERY_LOW` (+173 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 565 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `AlertRepo`, `InfusionService`, `DemoSeeder`, `PatientController`, `org.springframework.data.jpa.repository.JpaRepository`, `MqttGateway`, `AlertController`, `.bedView`, `MeController`, `.bind`, `org.springframework.transaction.annotation.Transactional`, `instant`, `Infusion`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **What connects `EMERGENCY`, `INFO`, `WARNING` to the rest of the system?**
  _178 weakly-connected nodes found - possible missing edges._
- **Should `AlertService` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._
- **Why does `Channel` connect `Channel` to `dataset.py`, `train.py`, `Pole`, `persistence.py`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.053555750658472345 - nodes in this community are weakly interconnected._
- **Should `InfusionService` be split into smaller, more focused modules?**
  _Cohesion score 0.06299603174603174 - nodes in this community are weakly interconnected._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07767722473604827 - nodes in this community are weakly interconnected._