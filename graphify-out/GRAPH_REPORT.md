# Graph Report - INFUTECH  (2026-12-23)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 2213 nodes · 4858 edges · 123 communities (79 shown, 44 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 320 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `169734c2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- infu_pole.ino
- server.ts
- instant
- app_state.dart
- steps
- Infusion
- web/package.json
- InfusionController
- api.dart
- WebSocketConfig.java
- steps
- BedDrawer.tsx
- org.springframework.security.core.Authentication
- sim.py
- with
- dependencies
- org.springframework.transaction.annotation.Transactional
- WardService
- PoleRepo
- store.ts
- models.dart
- InfusionRepo
- PatientsPage.tsx
- api.ts
- codemap.yml
- golden.py
- WardServiceTest
- AppProperties
- WardPage.tsx
- status_card.dart
- api_test.dart
- Ads1232
- numpy
- app_state_test.dart
- home_screen.dart
- PatientRepo
- V1__init.sql
- GoogleTokenVerifier
- login_screen.dart
- MqttGateway.java
- PrescriptionTest
- colors.dart
- AlertRepo
- Type
- notify.dart
- package:material_ui/material_ui.dart
- DeviceIngestService
- DatabaseUrlEnvironment.java
- WardServiceTest.java
- dashboard-app/package.json
- account_sheet.dart
- AlertService
- compilerOptions
- java.util.List
- TelemetryTimeTest
- infu
- PcCard.tsx
- widget_test.dart
- DeviceTokenRepo
- record.cjs
- ExampleInstrumentedTest.java
- call_nurse_button.dart
- Bed
- main.dart
- app_info.dart
- train.py
- org.junit.jupiter.api.Test
- NurseCallTest
- generate-icons.mjs
- TelemetrySample
- ApiExceptionHandler.java
- .tick
- spring
- GoogleTokenVerifierTest.java
- mqtt
- PolesPage.tsx
- application.yml
- alerts
- datasource
- Login
- core.py
- export_c.py
- web_button_web.dart
- jpa
- analysis_options.yaml
- Status
- V3__serverless.sql
- com.getcapacitor.BridgeActivity
- server/vercel.json
- app/build.gradle
- capacitor.build.gradle
- android/build.gradle
- capacitor.settings.gradle

## God Nodes (most connected - your core abstractions)
1. `WardService` - 50 edges
2. `AppProperties` - 46 edges
3. `PatientRepo` - 39 edges
4. `AlertService` - 38 edges
5. `PoleRepo` - 36 edges
6. `InfusionService` - 32 edges
7. `MqttGateway` - 31 edges
8. `AlertRepo` - 30 edges
9. `NurseRepo` - 30 edges
10. `DeviceIngestService` - 29 edges

## Surprising Connections (you probably didn't know these)
- `Pole` --uses--> `Channel`  [INFERRED]
  simulator/sim.py → ml/infu/core.py
- `Alert` --inherits--> `AlertView`  [EXTRACTED]
  web/src/demo/server.ts → web/src/types.ts
- `PrescriptionTest` --uses--> `Channel`  [INFERRED]
  ml/test_prescription.py → ml/infu/core.py
- `run()` --indirect_call--> `fast_forward()`  [INFERRED]
  ml/experiments/persistence.py → ml/infu/model.py
- `Infusion` --references--> `Patient`  [EXTRACTED]
  server/src/main/java/com/infuretro/server/domain/Infusion.java → server/src/main/java/com/infuretro/server/domain/Patient.java

## Import Cycles
- None detected.

## Communities (123 total, 44 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (22): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+14 more)

### Community 1 - "server.ts"
Cohesion: 0.06
Nodes (47): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+39 more)

### Community 2 - "instant"
Cohesion: 0.05
Nodes (8): JwtService, SecurityConfig, TopicAccess, WebSocketConfig, ChannelInterceptor, ChannelInterceptor, ProtocolAccessTest, Registration

### Community 3 - "app_state.dart"
Cohesion: 0.09
Nodes (39): Connect(), LinkArt(), App(), Mobile(), Action, amount(), Bed, Call (+31 more)

### Community 4 - "steps"
Cohesion: 0.08
Nodes (44): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+36 more)

### Community 5 - "Infusion"
Cohesion: 0.04
Nodes (38): api, _apply, awaitingNurse, banner, _callId, _calling, callNurse, cancelPendingGoogle (+30 more)

### Community 6 - "web/package.json"
Cohesion: 0.08
Nodes (31): allowedOrigins(), body(), createPairServer(), getSession(), handle(), setCookie(), dist, json() (+23 more)

### Community 7 - "InfusionController"
Cohesion: 0.06
Nodes (35): mark, paths, rendered, white, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode (+27 more)

### Community 8 - "api.dart"
Cohesion: 0.04
Nodes (44): defaults, env, runs-on, steps, concurrency, cancel-in-progress, group, run (+36 more)

### Community 9 - "WebSocketConfig.java"
Cohesion: 0.05
Nodes (38): _authenticate, _base, body, callNurse, _checkCurrent, code, _current, _defaultBase (+30 more)

### Community 10 - "steps"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 11 - "BedDrawer.tsx"
Cohesion: 0.10
Nodes (4): WardScope, InfusionService, PrescribeReq, ApiExceptionHandler

### Community 12 - "org.springframework.security.core.Authentication"
Cohesion: 0.11
Nodes (25): react-router-dom, DEMO, App(), Layout(), NAV, connectLive(), current(), down() (+17 more)

### Community 13 - "sim.py"
Cohesion: 0.12
Nodes (28): lucide-react, react, DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text (+20 more)

### Community 14 - "with"
Cohesion: 0.12
Nodes (25): api(), ApiError, InfusionPanel(), Probs(), AlertChart, ChartRegion, InfusionCharts, InfusionCharts() (+17 more)

### Community 15 - "dependencies"
Cohesion: 0.09
Nodes (8): BagPhysics, HttpTransport, inject(), log(), Pole, run(), on_connect(), start_control()

### Community 16 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.19
Nodes (14): Alerts, AlertRepo, BedRepo, InfusionRepo, PatientRepo, PoleRepo, RecordRepo, AlertService (+6 more)

### Community 17 - "WardService"
Cohesion: 0.06
Nodes (34): defaults, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, run (+26 more)

### Community 18 - "PoleRepo"
Cohesion: 0.06
Nodes (33): dependencies, flutter, flutter_local_notifications, flutter_localizations, flutter_secure_storage, google_sign_in, google_sign_in_web, http (+25 more)

### Community 19 - "store.ts"
Cohesion: 0.06
Nodes (31): environment, image, volumes, CORS_ORIGINS, DB_PASSWORD, DB_URL, GOOGLE_CLIENT_ID, JWT_SECRET (+23 more)

### Community 20 - "models.dart"
Cohesion: 0.07
Nodes (22): active, checkingFlow, color, createdAt, deviceOnline, dripSet, estimateAt, etaAt (+14 more)

### Community 21 - "InfusionRepo"
Cohesion: 0.09
Nodes (3): Mqtt, EmbeddedBroker, MqttGateway

### Community 22 - "PatientsPage.tsx"
Cohesion: 0.11
Nodes (5): Alert, Status, ACKED, OPEN, RESOLVED

### Community 23 - "api.ts"
Cohesion: 0.15
Nodes (8): SocialAccount, Provider, GOOGLE, SocialAccountRepo, AuthController, GoogleLogin, NurseLogin, PasswordChange

### Community 24 - "codemap.yml"
Cohesion: 0.17
Nodes (20): AdmitModal(), save(), AppQr(), BedCard(), BedDrawer(), Card(), Modal(), age() (+12 more)

### Community 25 - "golden.py"
Cohesion: 0.13
Nodes (3): MeController, TokenReq, NurseCallTest

### Community 27 - "AppProperties"
Cohesion: 0.14
Nodes (8): AppProperties, Device, Google, Jwt, Push, DeviceCommandQueue, DeviceKeyService, DeviceController

### Community 29 - "WardPage.tsx"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 30 - "status_card.dart"
Cohesion: 0.19
Nodes (11): main(), cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops() (+3 more)

### Community 32 - "Ads1232"
Cohesion: 0.13
Nodes (7): SessionAccount, Nurse, Role, HEAD, NURSE, NurseRepo, NurseController

### Community 33 - "numpy"
Cohesion: 0.15
Nodes (5): empty_before_removal(), run(), Channel, Output, windows()

### Community 34 - "app_state_test.dart"
Cohesion: 0.16
Nodes (4): AlertController, AssignReq, SnoozeReq, AlertView

### Community 35 - "home_screen.dart"
Cohesion: 0.09
Nodes (15): build, largeText, lastReceived, onAccount, status, _amount, build, day (+7 more)

### Community 36 - "PatientRepo"
Cohesion: 0.09
Nodes (12): Api, ApiException, api, login, main, payload, prefs, rejected (+4 more)

### Community 37 - "V1__init.sql"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 38 - "GoogleTokenVerifier"
Cohesion: 0.19
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 39 - "login_screen.dart"
Cohesion: 0.18
Nodes (5): InfusionController, NoteReq, RateReq, InfusionView, RecordView

### Community 40 - "MqttGateway.java"
Cohesion: 0.10
Nodes (15): AppState, api, _call, callNurse, linkedGoogleEmail, logout, logouts, main (+7 more)

### Community 41 - "PrescriptionTest"
Cohesion: 0.10
Nodes (13): Notice, build, _build, createState, dispose, _expanded, initState, _lifecycle (+5 more)

### Community 42 - "colors.dart"
Cohesion: 0.20
Nodes (5): PoleController, BindReq, BuzzerReq, CreateReq, PoleView

### Community 43 - "AlertRepo"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 44 - "Type"
Cohesion: 0.11
Nodes (16): build, _busy, createState, dispose, domesticPhone, _editing, _err, _form (+8 more)

### Community 47 - "DeviceIngestService"
Cohesion: 0.15
Nodes (4): Bed, Patient, Room, RoomRepo

### Community 48 - "DatabaseUrlEnvironment.java"
Cohesion: 0.11
Nodes (16): AppColors, bg, critical, criticalSoft, line, navy, normal, normalSoft (+8 more)

### Community 51 - "WardServiceTest.java"
Cohesion: 0.11
Nodes (16): extends, include, compilerOptions, isolatedModules, jsx, lib, module, moduleResolution (+8 more)

### Community 52 - "dashboard-app/package.json"
Cohesion: 0.17
Nodes (15): del(), post(), act(), PrescribeModal(), save(), PolesPage(), bind(), create() (+7 more)

### Community 53 - "account_sheet.dart"
Cohesion: 0.12
Nodes (12): check, clear, _id, init, instance, _key, Notify, _plugin (+4 more)

### Community 54 - "AlertService"
Cohesion: 0.12
Nodes (10): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, _Message, _NoticeRow, Brand (+2 more)

### Community 56 - "java.util.List"
Cohesion: 0.18
Nodes (15): Views, BedView, Color, EMPTY, GRAY, GREEN, ORANGE, RED (+7 more)

### Community 57 - "TelemetryTimeTest"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 58 - "infu"
Cohesion: 0.14
Nodes (11): HomeScreen, _HomeScreenState, build, _busy, CallNurseButton, _CallNurseButtonState, createState, didUpdateWidget (+3 more)

### Community 59 - "PcCard.tsx"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 60 - "widget_test.dart"
Cohesion: 0.19
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 61 - "DeviceTokenRepo"
Cohesion: 0.14
Nodes (11): _AccountSheet, _AccountSheetState, build, _busy, _confirm, createState, _error, initState (+3 more)

### Community 62 - "record.cjs"
Cohesion: 0.13
Nodes (4): bag, main, now, snapshot

### Community 63 - "ExampleInstrumentedTest.java"
Cohesion: 0.25
Nodes (9): click(), connect(), exercise(), local_only(), view(), locked(), read_code(), single_bed() (+1 more)

### Community 64 - "call_nurse_button.dart"
Cohesion: 0.14
Nodes (14): qrcode, react-dom, recharts, @stomp/stompjs, zustand, dependencies, lucide-react@^0.460.0, qrcode@^1.5.4 (+6 more)

### Community 65 - "Bed"
Cohesion: 0.27
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 66 - "main.dart"
Cohesion: 0.15
Nodes (7): Infusion, Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 67 - "app_info.dart"
Cohesion: 0.24
Nodes (4): PatientLogin, AdmitReq, PatientPhone, PatientPhoneTest

### Community 68 - "train.py"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 69 - "org.junit.jupiter.api.Test"
Cohesion: 0.23
Nodes (10): AI_LABEL, AiLine(), AlertItem(), STYLE, Pattern(), Empty(), PageHeader(), ago() (+2 more)

### Community 71 - "NurseCallTest"
Cohesion: 0.18
Nodes (3): TelemetrySample, Key, SampleRepo

### Community 73 - "TelemetrySample"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 75 - ".tick"
Cohesion: 0.18
Nodes (4): appState, build, initializeDateFormatting, main

### Community 76 - "spring"
Cohesion: 0.18
Nodes (7): build, email, open, operatorName, package, policy, showAppInfo

### Community 77 - "GoogleTokenVerifierTest.java"
Cohesion: 0.27
Nodes (4): build(), main(), report(), scenario_eval()

### Community 79 - "PolesPage.tsx"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 81 - "application.yml"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 82 - "alerts"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 83 - "datasource"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 84 - "Login"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 85 - "core.py"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 86 - "export_c.py"
Cohesion: 0.36
Nodes (6): Login(), done(), onGoogle(), submit(), AuthState, User

### Community 88 - "jpa"
Cohesion: 0.38
Nodes (3): arr(), cfloat(), main()

### Community 93 - "com.getcapacitor.BridgeActivity"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 94 - "server/vercel.json"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 95 - "app/build.gradle"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 96 - "capacitor.build.gradle"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **284 isolated node(s):** `EMERGENCY`, `INFO`, `WARNING`, `BAG_CHANGED`, `BATTERY_LOW` (+279 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 939 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **44 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `org.springframework.transaction.annotation.Transactional` to `InfusionRepo`, `PatientsPage.tsx`, `golden.py`, `WardServiceTest`, `AppProperties`, `api_test.dart`, `Ads1232`, `app_state_test.dart`, `login_screen.dart`, `colors.dart`, `InfusionService`, `widget_test.dart`, `Bed`, `android/settings.gradle`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **What connects `EMERGENCY`, `INFO`, `WARNING` to the rest of the system?**
  _284 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05136986301369863 - nodes in this community are weakly interconnected._
- **Why does `AppProperties` connect `AppProperties` to `infu_pole.ino`, `instant`, `org.springframework.transaction.annotation.Transactional`, `InfusionRepo`, `WardServiceTest`, `Channel`, `api_test.dart`, `widget_test.dart`, `DemoSeeder`, `generate-icons.mjs`, `web/vercel.json`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.056338028169014086 - nodes in this community are weakly interconnected._
- **Why does `InfusionRepo` connect `org.springframework.transaction.annotation.Transactional` to `infu_pole.ino`, `BedDrawer.tsx`, `PatientsPage.tsx`, `api_test.dart`, `login_screen.dart`, `InfusionService`, `google_auth.dart`, `widget_test.dart`, `main.dart`, `device`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `instant` be split into smaller, more focused modules?**
  _Cohesion score 0.051560379918588875 - nodes in this community are weakly interconnected._