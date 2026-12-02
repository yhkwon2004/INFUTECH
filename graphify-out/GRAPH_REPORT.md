# Graph Report - INFUTECH  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1508 nodes · 3354 edges · 96 communities (65 shown, 31 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 198 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3e5eb5f9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- infu_pole.ino
- server.ts
- app_state.dart
- AppProperties
- sim.py
- instant
- api.dart
- MqttGateway
- package.json
- AlertService
- WardService
- DeviceIngestService
- WardPage.tsx
- codemap.yml
- .of
- Channel
- org.springframework.data.jpa.repository.JpaRepository
- models.dart
- pubspec.yaml
- WebSocketConfig.java
- Ads1232
- PoleController
- dataset.py
- InfusionController
- V1__init.sql
- PolesPage.tsx
- BedDrawer.tsx
- store.ts
- InfusionService
- PatientController
- api.ts
- SecurityConfig.java
- numpy
- Type
- google_auth.dart
- AuthController
- GoogleLogin
- DemoSeeder
- PoleRepo
- GoogleTokenVerifier
- SocialAccount
- App.tsx
- Views
- compilerOptions
- colors.dart
- google_button.dart
- login_screen.dart
- infu
- home_screen.dart
- org.springframework.security.core.Authentication
- record.cjs
- dependencies
- Bed
- live.ts
- train.py
- DatabaseUrlEnvironment.java
- .verify
- persistence.py
- spring
- main.dart
- call_nurse_button.dart
- ApiExceptionHandler.java
- Nurse
- .alertView
- mqtt
- friendly_header.dart
- status_card.dart
- EmbeddedBroker.java
- JwtService
- application.yml
- alerts
- datasource
- web/vercel.json
- export_c.py
- InfuServerApplication.java
- DeviceTokenRepo
- Status
- web_button_web.dart
- AlertItem.tsx
- jpa
- analysis_options.yaml
- widget_test.dart
- Status
- device
- V3__serverless.sql
- AdmitModal.tsx
- server/vercel.json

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
- `Patient` --references--> `Bed`  [EXTRACTED]
  server/src/main/java/com/infuretro/server/domain/Patient.java → server/src/main/java/com/infuretro/server/domain/Bed.java
- `Patient` --references--> `Nurse`  [EXTRACTED]
  server/src/main/java/com/infuretro/server/domain/Patient.java → server/src/main/java/com/infuretro/server/domain/Nurse.java

## Import Cycles
- None detected.

## Communities (96 total, 31 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (46): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+38 more)

### Community 1 - "server.ts"
Cohesion: 0.08
Nodes (44): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+36 more)

### Community 2 - "app_state.dart"
Cohesion: 0.05
Nodes (30): api, _apply, AppState, banner, callNurse, cancelPendingGoogle, dismissBanner, dispose (+22 more)

### Community 3 - "AppProperties"
Cohesion: 0.10
Nodes (9): AppProperties, Alerts, Device, Google, Jwt, Push, Pole, DeviceKeyService (+1 more)

### Community 4 - "sim.py"
Cohesion: 0.09
Nodes (8): BagPhysics, HttpTransport, inject(), log(), Pole, run(), on_connect(), start_control()

### Community 6 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 8 - "package.json"
Cohesion: 0.10
Nodes (25): tailwindcss, @tailwindcss/vite, @types/node, @types/react, @types/react-dom, typescript, vite, @vitejs/plugin-react (+17 more)

### Community 9 - "AlertService"
Cohesion: 0.15
Nodes (4): AlertService, Ctx, Extra, PushService

### Community 10 - "WardService"
Cohesion: 0.18
Nodes (9): AlertRepo, BedRepo, InfusionRepo, NurseRepo, PatientRepo, WardService, AlertController, NurseController (+1 more)

### Community 12 - "WardPage.tsx"
Cohesion: 0.25
Nodes (19): lucide-react, AdmitModal(), AlertItem(), BedDrawer(), Btn(), Card(), CardTitle(), Empty() (+11 more)

### Community 14 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 16 - "Channel"
Cohesion: 0.13
Nodes (4): run(), Channel, Output, windows()

### Community 17 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.16
Nodes (3): TelemetrySample, Key, SampleRepo

### Community 18 - "models.dart"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 19 - "pubspec.yaml"
Cohesion: 0.09
Nodes (22): dependencies, flutter, google_sign_in, google_sign_in_web, http, intl, shared_preferences, stomp_dart_client (+14 more)

### Community 21 - "Ads1232"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 22 - "PoleController"
Cohesion: 0.18
Nodes (4): PoleController, BindReq, BuzzerReq, CreateReq

### Community 23 - "dataset.py"
Cohesion: 0.21
Nodes (10): cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 24 - "InfusionController"
Cohesion: 0.19
Nodes (6): InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 25 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 26 - "PolesPage.tsx"
Cohesion: 0.20
Nodes (18): api(), del(), post(), act(), Field(), ago(), PolesPage(), bind() (+10 more)

### Community 27 - "BedDrawer.tsx"
Cohesion: 0.21
Nodes (17): BedCard(), InfusionPanel(), Probs(), Inf, clock(), COLOR, eta(), LABEL (+9 more)

### Community 28 - "store.ts"
Cohesion: 0.13
Nodes (10): muteAll(), AuthState, recount(), SEV, sortAlerts(), WardState, AlertView, BedView (+2 more)

### Community 30 - "PatientController"
Cohesion: 0.15
Nodes (5): Infusion, Patient, PatientController, AdmitReq, UpdateReq

### Community 31 - "api.ts"
Cohesion: 0.16
Nodes (13): ApiError, DEMO, DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text (+5 more)

### Community 34 - "numpy"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 35 - "Type"
Cohesion: 0.11
Nodes (17): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+9 more)

### Community 36 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 38 - "GoogleLogin"
Cohesion: 0.17
Nodes (4): GoogleUser, GoogleLogin, NurseLogin, PatientLogin

### Community 39 - "DemoSeeder"
Cohesion: 0.19
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 40 - "PoleRepo"
Cohesion: 0.26
Nodes (5): InfusionRecord, PoleRepo, RecordRepo, Broadcaster, RuleEngine

### Community 42 - "SocialAccount"
Cohesion: 0.24
Nodes (4): SocialAccount, Provider, GOOGLE, SocialAccountRepo

### Community 43 - "App.tsx"
Cohesion: 0.28
Nodes (11): react, react-router-dom, App(), Layout(), NAV, disconnectLive(), Login(), done() (+3 more)

### Community 44 - "Views"
Cohesion: 0.22
Nodes (14): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+6 more)

### Community 45 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 46 - "colors.dart"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 47 - "google_button.dart"
Cohesion: 0.15
Nodes (8): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, MedicationInfoCard, StatusCard

### Community 48 - "login_screen.dart"
Cohesion: 0.15
Nodes (11): build, _build, _busy, createState, _err, LoginScreen, _LoginScreenState, _phone (+3 more)

### Community 49 - "infu"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 50 - "home_screen.dart"
Cohesion: 0.18
Nodes (3): build, _build, showAccountSheet

### Community 52 - "record.cjs"
Cohesion: 0.17
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 53 - "dependencies"
Cohesion: 0.17
Nodes (12): react-dom, recharts, @stomp/stompjs, zustand, dependencies, lucide-react@^0.460.0, react@^19.0.0, react-dom@^19.0.0 (+4 more)

### Community 54 - "Bed"
Cohesion: 0.20
Nodes (3): Bed, Room, RoomRepo

### Community 55 - "live.ts"
Cohesion: 0.30
Nodes (9): save(), PrescribeModal(), save(), startDemo(), connectLive(), poll(), refresh(), alarm() (+1 more)

### Community 56 - "train.py"
Cohesion: 0.27
Nodes (4): build(), main(), report(), scenario_eval()

### Community 61 - "spring"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 62 - "main.dart"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 63 - "call_nurse_button.dart"
Cohesion: 0.25
Nodes (7): build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState, _press

### Community 65 - "Nurse"
Cohesion: 0.25
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 67 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 68 - "friendly_header.dart"
Cohesion: 0.25
Nodes (5): build, FriendlyHeader, live, onAccount, s

### Community 69 - "status_card.dart"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 72 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 73 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 74 - "datasource"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 75 - "web/vercel.json"
Cohesion: 0.25
Nodes (7): buildCommand, framework, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 77 - "export_c.py"
Cohesion: 0.38
Nodes (3): arr(), cfloat(), main()

### Community 80 - "Status"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 82 - "AlertItem.tsx"
Cohesion: 0.47
Nodes (4): AI_LABEL, AiLine(), STYLE, Pattern()

### Community 83 - "jpa"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 84 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 86 - "Status"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 87 - "device"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 88 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

### Community 89 - "AdmitModal.tsx"
Cohesion: 0.50
Nodes (3): NO_BEDS, NurseView, PatientView

## Knowledge Gaps
- **178 isolated node(s):** `buf`, `buf`, `GRAPHIFY_BACKEND`, `GRAPHIFY_QUERY_LOG_DISABLE`, `active` (+173 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 581 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **31 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `org.springframework.transaction.annotation.Transactional`, `.alertView`, `instant`, `DemoSeeder`, `PoleRepo`, `MqttGateway`, `.bedView`, `.of`, `org.springframework.security.core.Authentication`, `InfusionController`, `PatientController`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **What connects `buf`, `buf`, `GRAPHIFY_BACKEND` to the rest of the system?**
  _178 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.053555750658472345 - nodes in this community are weakly interconnected._
- **Why does `Alert` connect `instant` to `Nurse`, `Type`, `PoleRepo`, `AlertService`, `WardService`, `.bedView`, `.of`, `org.springframework.data.jpa.repository.JpaRepository`, `Status`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0784313725490196 - nodes in this community are weakly interconnected._
- **Why does `MqttGateway` connect `MqttGateway` to `org.springframework.transaction.annotation.Transactional`, `AppProperties`, `EmbeddedBroker.java`, `PoleRepo`, `AlertService`, `WardService`, `DeviceIngestService`, `InfusionService`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `app_state.dart` be split into smaller, more focused modules?**
  _Cohesion score 0.05263157894736842 - nodes in this community are weakly interconnected._