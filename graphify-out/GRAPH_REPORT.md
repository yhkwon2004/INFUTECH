# Graph Report - INFUTECH  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1461 nodes · 3257 edges · 92 communities (61 shown, 31 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 194 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `740dcded`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AuthController
- server.ts
- org.springframework.transaction.annotation.Transactional
- WebSocketConfig.java
- WardService
- package.json
- app_state.dart
- api.dart
- org.springframework.data.jpa.repository.JpaRepository
- infu_pole.ino
- WardPage.tsx
- store.ts
- api
- org.springframework.security.core.Authentication
- codemap.yml
- types.ts
- models.dart
- pubspec.yaml
- Ads1232
- Channel
- PatientController
- InfusionController
- V1__init.sql
- AppProperties
- DemoSeeder
- dataset.py
- numpy
- Type
- DeviceCommandQueue
- sim.py
- .prescribe
- google_auth.dart
- Pole
- infu_core.c
- BedDrawer.tsx
- DeviceTokenRepo
- Views
- compilerOptions
- colors.dart
- google_button.dart
- Alert
- home_screen.dart
- .overview
- infu
- login_screen.dart
- train.py
- EmbeddedBroker.java
- TelemetrySample
- call_nurse_button.dart
- DatabaseUrlEnvironment.java
- .raise
- CnnModel
- persistence.py
- .bind
- spring
- main.dart
- mqtt
- friendly_header.dart
- status_card.dart
- application.yml
- alerts
- datasource
- PolesPage.tsx
- web/vercel.json
- infu_core.h
- test_golden.c
- export_c.py
- InfuServerApplication.java
- Status
- web_button_web.dart
- .command
- AlertItem.tsx
- flyway
- analysis_options.yaml
- widget_test.dart
- Status
- V3__serverless.sql
- device
- server/vercel.json
- AppState

## God Nodes (most connected - your core abstractions)
1. `WardService` - 43 edges
2. `AlertService` - 35 edges
3. `AppProperties` - 34 edges
4. `InfusionService` - 32 edges
5. `MqttGateway` - 31 edges
6. `AlertRepo` - 27 edges
7. `InfusionRepo` - 27 edges
8. `PatientRepo` - 26 edges
9. `Broadcaster` - 25 edges
10. `PoleRepo` - 25 edges

## Surprising Connections (you probably didn't know these)
- `Alert` --inherits--> `AlertView`  [EXTRACTED]
  web/src/demo/server.ts → web/src/types.ts
- `run()` --indirect_call--> `fast_forward()`  [INFERRED]
  ml/experiments/persistence.py → ml/infu/model.py
- `main()` --calls--> `infu_channel_init()`  [INFERRED]
  firmware/test/host/test_golden.c → firmware/lib/infu_core/infu_core.c
- `main()` --calls--> `infu_channel_step()`  [INFERRED]
  firmware/test/host/test_golden.c → firmware/lib/infu_core/infu_core.c
- `sendEvent()` --references--> `infu_output_t`  [EXTRACTED]
  firmware/infu_pole/infu_pole.ino → firmware/lib/infu_core/infu_core.h

## Import Cycles
- None detected.

## Communities (92 total, 31 thin omitted)

### Community 0 - "AuthController"
Cohesion: 0.05
Nodes (14): JwtService, SocialAccount, Provider, GOOGLE, SocialAccountRepo, GoogleTokenVerifier, GoogleUser, ApiExceptionHandler (+6 more)

### Community 1 - "server.ts"
Cohesion: 0.08
Nodes (45): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+37 more)

### Community 3 - "WebSocketConfig.java"
Cohesion: 0.07
Nodes (3): SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 4 - "WardService"
Cohesion: 0.16
Nodes (18): Alerts, MqttGateway, AlertRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo (+10 more)

### Community 5 - "package.json"
Cohesion: 0.07
Nodes (36): react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/react, @types/react-dom, typescript (+28 more)

### Community 6 - "app_state.dart"
Cohesion: 0.06
Nodes (29): api, _apply, banner, callNurse, cancelPendingGoogle, dismissBanner, dispose, googleEmail (+21 more)

### Community 7 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 8 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.11
Nodes (6): Bed, Pole, Room, BedRepo, RoomRepo, SampleRepo

### Community 9 - "infu_pole.ino"
Cohesion: 0.09
Nodes (20): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), loadConfig() (+12 more)

### Community 10 - "WardPage.tsx"
Cohesion: 0.21
Nodes (23): lucide-react, AdmitModal(), save(), AlertItem(), BedCard(), BedDrawer(), Btn(), Card() (+15 more)

### Community 11 - "store.ts"
Cohesion: 0.15
Nodes (18): react, react-router-dom, ApiError, DEMO, App(), Layout(), NAV, disconnectLive() (+10 more)

### Community 12 - "api"
Cohesion: 0.13
Nodes (22): api(), del(), post(), act(), DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL (+14 more)

### Community 13 - "org.springframework.security.core.Authentication"
Cohesion: 0.14
Nodes (4): AlertController, AssignReq, SnoozeReq, TokenReq

### Community 14 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 15 - "types.ts"
Cohesion: 0.14
Nodes (14): connectLive(), poll(), muteAll(), alarm(), beep(), WardState, AlertView, BedView (+6 more)

### Community 16 - "models.dart"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 17 - "pubspec.yaml"
Cohesion: 0.09
Nodes (22): dependencies, flutter, google_sign_in, google_sign_in_web, http, intl, shared_preferences, stomp_dart_client (+14 more)

### Community 19 - "Ads1232"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 20 - "Channel"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 21 - "PatientController"
Cohesion: 0.13
Nodes (5): Infusion, Patient, PatientController, AdmitReq, UpdateReq

### Community 22 - "InfusionController"
Cohesion: 0.18
Nodes (7): PrescribeReq, InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 23 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 24 - "AppProperties"
Cohesion: 0.13
Nodes (5): AppProperties, Device, Google, Jwt, Push

### Community 25 - "DemoSeeder"
Cohesion: 0.17
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 26 - "dataset.py"
Cohesion: 0.23
Nodes (9): cases(), main(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event, random_spec() (+1 more)

### Community 27 - "numpy"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 28 - "Type"
Cohesion: 0.11
Nodes (17): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+9 more)

### Community 30 - "sim.py"
Cohesion: 0.18
Nodes (5): HttpTransport, inject(), log(), run(), on_connect()

### Community 32 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 34 - "infu_core.c"
Cohesion: 0.29
Nodes (16): fill_out(), infu_channel_ack(), infu_channel_init(), infu_channel_set_prescription(), infu_channel_step(), infu_channel_t, infu_cnn_forward(), infu_label_name() (+8 more)

### Community 35 - "BedDrawer.tsx"
Cohesion: 0.24
Nodes (14): recharts, InfusionPanel(), Probs(), Inf, clock(), COLOR, eta(), LABEL (+6 more)

### Community 36 - "DeviceTokenRepo"
Cohesion: 0.25
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 38 - "Views"
Cohesion: 0.22
Nodes (14): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+6 more)

### Community 39 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 40 - "colors.dart"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 41 - "google_button.dart"
Cohesion: 0.15
Nodes (8): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, MedicationInfoCard, StatusCard

### Community 42 - "Alert"
Cohesion: 0.15
Nodes (5): Alert, Nurse, Role, HEAD, NURSE

### Community 43 - "home_screen.dart"
Cohesion: 0.18
Nodes (3): build, _build, showAccountSheet

### Community 45 - "infu"
Cohesion: 0.15
Nodes (13): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+5 more)

### Community 46 - "login_screen.dart"
Cohesion: 0.18
Nodes (11): build, _build, _busy, createState, _err, LoginScreen, _LoginScreenState, _phone (+3 more)

### Community 47 - "train.py"
Cohesion: 0.26
Nodes (5): build(), make_sequence(), main(), report(), scenario_eval()

### Community 50 - "call_nurse_button.dart"
Cohesion: 0.20
Nodes (7): build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState, _press

### Community 56 - "spring"
Cohesion: 0.20
Nodes (10): default-property-inclusion, serialization.write-dates-as-timestamps, hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, spring, application.name (+2 more)

### Community 57 - "main.dart"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 59 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 60 - "friendly_header.dart"
Cohesion: 0.25
Nodes (5): build, FriendlyHeader, live, onAccount, s

### Community 61 - "status_card.dart"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 63 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 64 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 65 - "datasource"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 66 - "PolesPage.tsx"
Cohesion: 0.36
Nodes (7): ago(), PolesPage(), bind(), load(), Row, NO_BEDS, PoleView

### Community 67 - "web/vercel.json"
Cohesion: 0.25
Nodes (7): buildCommand, framework, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 69 - "infu_core.h"
Cohesion: 0.29
Nodes (4): infu_fsm_name(), infu_fsm_t, infu_phase_name(), infu_phase_t

### Community 71 - "export_c.py"
Cohesion: 0.38
Nodes (3): arr(), cfloat(), main()

### Community 73 - "Status"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 77 - "AlertItem.tsx"
Cohesion: 0.47
Nodes (4): AI_LABEL, AiLine(), STYLE, Pattern()

### Community 79 - "flyway"
Cohesion: 0.40
Nodes (5): create-schemas, default-schema, enabled, schemas, flyway

### Community 80 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 82 - "Status"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 83 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

### Community 84 - "device"
Cohesion: 0.67
Nodes (3): ingest-enabled, key, device

## Knowledge Gaps
- **178 isolated node(s):** `GOOGLE`, `GRAPHIFY_BACKEND`, `GRAPHIFY_QUERY_LOG_DISABLE`, `active`, `color` (+173 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 564 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **31 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `org.springframework.transaction.annotation.Transactional`, `org.springframework.data.jpa.repository.JpaRepository`, `.overview`, `org.springframework.security.core.Authentication`, `.bedView`, `PatientController`, `.rank`, `.bind`, `InfusionController`, `DemoSeeder`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **What connects `GOOGLE`, `GRAPHIFY_BACKEND`, `GRAPHIFY_QUERY_LOG_DISABLE` to the rest of the system?**
  _178 weakly-connected nodes found - possible missing edges._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.05185185185185185 - nodes in this community are weakly interconnected._
- **Why does `AppProperties` connect `AppProperties` to `AuthController`, `org.springframework.transaction.annotation.Transactional`, `WebSocketConfig.java`, `WardService`, `DeviceCommandQueue.java`, `EmbeddedBroker.java`, `CnnModel`, `DemoSeeder`, `DeviceCommandQueue`, `MqttGateway.java`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07767722473604827 - nodes in this community are weakly interconnected._
- **Should `org.springframework.transaction.annotation.Transactional` be split into smaller, more focused modules?**
  _Cohesion score 0.12727272727272726 - nodes in this community are weakly interconnected._
- **Should `WebSocketConfig.java` be split into smaller, more focused modules?**
  _Cohesion score 0.06565656565656566 - nodes in this community are weakly interconnected._