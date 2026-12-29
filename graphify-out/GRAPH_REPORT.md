# Graph Report - INFUTECH  (2026-12-29)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 2249 nodes · 4925 edges · 130 communities (79 shown, 51 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 320 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ab149094`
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
- Channel
- WardPage.tsx
- status_card.dart
- api_test.dart
- Ads1232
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
- InfusionService
- google_auth.dart
- WardServiceTest.java
- dashboard-app/package.json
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
- DemoSeeder
- NurseCallTest
- generate-icons.mjs
- TelemetrySample
- ApiExceptionHandler.java
- spring
- GoogleTokenVerifierTest.java
- mqtt
- PolesPage.tsx
- web/vercel.json
- application.yml
- alerts
- datasource
- Login
- core.py
- export_c.py
- web_button_web.dart
- jpa
- Status
- device
- V3__serverless.sql
- com.getcapacitor.BridgeActivity
- server/vercel.json
- app/build.gradle
- capacitor.build.gradle
- android/build.gradle
- capacitor.settings.gradle
- android/settings.gradle
- variables.gradle
- PatientStatus
- String?
- NurseView
- RecordView
- SamplePoint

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

## Communities (130 total, 51 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.07
Nodes (47): Connect(), Bag(), fluid, Pouch(), ticks, App(), Mobile(), Action (+39 more)

### Community 1 - "server.ts"
Cohesion: 0.06
Nodes (47): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), handleResponse() (+39 more)

### Community 2 - "instant"
Cohesion: 0.08
Nodes (44): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+36 more)

### Community 3 - "app_state.dart"
Cohesion: 0.11
Nodes (34): AdmitModal(), save(), BedCard(), BedDrawer(), InfusionPanel(), Probs(), AlertChart, ChartRegion (+26 more)

### Community 4 - "steps"
Cohesion: 0.04
Nodes (38): api, _apply, awaitingNurse, banner, _callId, _calling, callNurse, cancelPendingGoogle (+30 more)

### Community 5 - "Infusion"
Cohesion: 0.08
Nodes (31): allowedOrigins(), body(), createPairServer(), getSession(), handle(), setCookie(), dist, json() (+23 more)

### Community 6 - "web/package.json"
Cohesion: 0.06
Nodes (35): mark, paths, rendered, white, tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode (+27 more)

### Community 7 - "InfusionController"
Cohesion: 0.04
Nodes (44): defaults, env, runs-on, steps, concurrency, cancel-in-progress, group, run (+36 more)

### Community 8 - "api.dart"
Cohesion: 0.05
Nodes (38): _authenticate, _base, body, callNurse, _checkCurrent, code, _current, _defaultBase (+30 more)

### Community 9 - "WebSocketConfig.java"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 10 - "steps"
Cohesion: 0.15
Nodes (14): MqttGateway, BedRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo, WardRepo (+6 more)

### Community 11 - "BedDrawer.tsx"
Cohesion: 0.10
Nodes (26): startDemo(), connectLive(), current(), down(), poll(), recheck(), visible(), disconnectLive() (+18 more)

### Community 12 - "org.springframework.security.core.Authentication"
Cohesion: 0.11
Nodes (4): Alerts, DeviceIngestService, DeviceController, TelemetryTimeTest

### Community 13 - "sim.py"
Cohesion: 0.09
Nodes (8): BagPhysics, HttpTransport, inject(), log(), Pole, run(), on_connect(), start_control()

### Community 14 - "with"
Cohesion: 0.10
Nodes (8): Alert, Status, ACKED, OPEN, RESOLVED, AlertRepo, AlertController, AssignReq

### Community 15 - "dependencies"
Cohesion: 0.06
Nodes (34): defaults, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, run (+26 more)

### Community 16 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.06
Nodes (33): dependencies, flutter, flutter_local_notifications, flutter_localizations, flutter_secure_storage, google_sign_in, google_sign_in_web, http (+25 more)

### Community 17 - "WardService"
Cohesion: 0.13
Nodes (9): SocialAccount, Provider, GOOGLE, SocialAccountRepo, AuthController, GoogleLogin, NurseLogin, PasswordChange (+1 more)

### Community 19 - "store.ts"
Cohesion: 0.11
Nodes (7): Infusion, Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 20 - "models.dart"
Cohesion: 0.06
Nodes (31): environment, image, volumes, CORS_ORIGINS, DB_PASSWORD, DB_URL, GOOGLE_CLIENT_ID, JWT_SECRET (+23 more)

### Community 21 - "InfusionRepo"
Cohesion: 0.11
Nodes (5): Patient, PatientController, AdmitReq, UpdateReq, PatientView

### Community 22 - "PatientsPage.tsx"
Cohesion: 0.07
Nodes (22): active, checkingFlow, color, createdAt, deviceOnline, dripSet, estimateAt, etaAt (+14 more)

### Community 23 - "api.ts"
Cohesion: 0.12
Nodes (3): AlertService, Ctx, Extra

### Community 24 - "codemap.yml"
Cohesion: 0.16
Nodes (3): InfusionRecord, InfusionService, PrescribeReq

### Community 26 - "WardServiceTest"
Cohesion: 0.15
Nodes (19): api(), ApiError, del(), post(), act(), ago(), PolesPage(), bind() (+11 more)

### Community 27 - "AppProperties"
Cohesion: 0.09
Nodes (15): build, largeText, lastReceived, onAccount, status, _amount, build, day (+7 more)

### Community 28 - "Channel"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 29 - "WardPage.tsx"
Cohesion: 0.19
Nodes (11): main(), cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops() (+3 more)

### Community 30 - "status_card.dart"
Cohesion: 0.15
Nodes (5): empty_before_removal(), run(), Channel, Output, windows()

### Community 31 - "api_test.dart"
Cohesion: 0.21
Nodes (17): lucide-react, AI_LABEL, AiLine(), AlertItem(), STYLE, Pattern(), Card(), CardTitle() (+9 more)

### Community 32 - "Ads1232"
Cohesion: 0.09
Nodes (17): Api, AppState, api, _call, callNurse, _FakeApi, linkedGoogleEmail, logout (+9 more)

### Community 35 - "home_screen.dart"
Cohesion: 0.18
Nodes (16): react, react-router-dom, DEMO, App(), AppQr(), Layout(), NAV, AppDownload() (+8 more)

### Community 36 - "PatientRepo"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 37 - "V1__init.sql"
Cohesion: 0.19
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 38 - "GoogleTokenVerifier"
Cohesion: 0.13
Nodes (14): Views, BedView, Color, EMPTY, GRAY, GREEN, ORANGE, RED (+6 more)

### Community 39 - "login_screen.dart"
Cohesion: 0.10
Nodes (13): Notice, build, _build, createState, dispose, _expanded, initState, _lifecycle (+5 more)

### Community 40 - "MqttGateway.java"
Cohesion: 0.17
Nodes (5): PoleController, BindReq, BuzzerReq, CreateReq, PoleView

### Community 41 - "PrescriptionTest"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 42 - "colors.dart"
Cohesion: 0.10
Nodes (10): ApiException, api, login, main, payload, prefs, rejected, reply (+2 more)

### Community 43 - "AlertRepo"
Cohesion: 0.10
Nodes (4): bag, main, now, snapshot

### Community 45 - "notify.dart"
Cohesion: 0.24
Nodes (5): InfusionController, NoteReq, RateReq, InfusionView, RecordView

### Community 46 - "package:material_ui/material_ui.dart"
Cohesion: 0.11
Nodes (16): build, _busy, createState, dispose, domesticPhone, _editing, _err, _form (+8 more)

### Community 47 - "DeviceIngestService"
Cohesion: 0.18
Nodes (6): AppProperties, Device, Google, Jwt, Push, DeviceCommandQueue

### Community 50 - "google_auth.dart"
Cohesion: 0.11
Nodes (17): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+9 more)

### Community 51 - "WardServiceTest.java"
Cohesion: 0.11
Nodes (12): check, clear, _id, init, instance, _key, Notify, _plugin (+4 more)

### Community 52 - "dashboard-app/package.json"
Cohesion: 0.11
Nodes (16): AppColors, bg, critical, criticalSoft, line, navy, normal, normalSoft (+8 more)

### Community 54 - "AlertService"
Cohesion: 0.19
Nodes (4): SnoozeReq, AlertView, NurseView, Workload

### Community 55 - "compilerOptions"
Cohesion: 0.11
Nodes (16): extends, include, compilerOptions, isolatedModules, jsx, lib, module, moduleResolution (+8 more)

### Community 60 - "widget_test.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 61 - "DeviceTokenRepo"
Cohesion: 0.13
Nodes (10): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, _Message, _NoticeRow, Brand (+2 more)

### Community 62 - "record.cjs"
Cohesion: 0.14
Nodes (11): HomeScreen, _HomeScreenState, build, _busy, CallNurseButton, _CallNurseButtonState, createState, didUpdateWidget (+3 more)

### Community 63 - "ExampleInstrumentedTest.java"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 64 - "call_nurse_button.dart"
Cohesion: 0.14
Nodes (11): _AccountSheet, _AccountSheetState, build, _busy, _confirm, createState, _error, initState (+3 more)

### Community 65 - "Bed"
Cohesion: 0.25
Nodes (9): click(), connect(), exercise(), local_only(), view(), locked(), read_code(), single_bed() (+1 more)

### Community 67 - "app_info.dart"
Cohesion: 0.14
Nodes (14): qrcode, react-dom, recharts, @stomp/stompjs, zustand, dependencies, lucide-react@^0.460.0, qrcode@^1.5.4 (+6 more)

### Community 68 - "train.py"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 69 - "org.junit.jupiter.api.Test"
Cohesion: 0.15
Nodes (10): build, compact, InfusionPouch, level, liquidColor, onDark, paint, percent (+2 more)

### Community 70 - "DemoSeeder"
Cohesion: 0.24
Nodes (3): TopicAccess, ChannelInterceptor, ChannelInterceptor

### Community 71 - "NurseCallTest"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 72 - "generate-icons.mjs"
Cohesion: 0.31
Nodes (9): PcCard(), askNotify(), emit(), installed(), InstallEvent, notifyState(), promptInstall(), subs (+1 more)

### Community 74 - "ApiExceptionHandler.java"
Cohesion: 0.17
Nodes (7): build, email, open, operatorName, package, policy, showAppInfo

### Community 77 - "GoogleTokenVerifierTest.java"
Cohesion: 0.30
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 78 - "mqtt"
Cohesion: 0.18
Nodes (4): appState, build, initializeDateFormatting, main

### Community 79 - "PolesPage.tsx"
Cohesion: 0.27
Nodes (4): build(), main(), report(), scenario_eval()

### Community 82 - "alerts"
Cohesion: 0.25
Nodes (3): Bed, Room, RoomRepo

### Community 84 - "Login"
Cohesion: 0.24
Nodes (8): DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text, Window, NATIVE_APP

### Community 85 - "core.py"
Cohesion: 0.24
Nodes (3): TelemetrySample, Key, SampleRepo

### Community 88 - "jpa"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 91 - "device"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 92 - "V3__serverless.sql"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 93 - "com.getcapacitor.BridgeActivity"
Cohesion: 0.25
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 94 - "server/vercel.json"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 95 - "app/build.gradle"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 96 - "capacitor.build.gradle"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 98 - "capacitor.settings.gradle"
Cohesion: 0.38
Nodes (3): arr(), cfloat(), main()

### Community 100 - "variables.gradle"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 101 - "PatientStatus"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 102 - "String?"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 103 - "NurseView"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **292 isolated node(s):** `buf`, `buf`, `ACKED`, `OPEN`, `RESOLVED` (+287 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 966 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **51 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `steps` to `with`, `WardService`, `PoleRepo`, `store.ts`, `InfusionRepo`, `golden.py`, `GoogleTokenVerifier`, `MqttGateway.java`, `notify.dart`, `DeviceIngestService`, `AlertService`, `TelemetryTimeTest`, `datasource`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **What connects `buf`, `buf`, `ACKED` to the rest of the system?**
  _292 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.07330618289522399 - nodes in this community are weakly interconnected._
- **Why does `InfusionRepo` connect `steps` to `org.springframework.security.core.Authentication`, `with`, `store.ts`, `InfusionRepo`, `api.ts`, `codemap.yml`, `golden.py`, `notify.dart`, `TelemetryTimeTest`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.056338028169014086 - nodes in this community are weakly interconnected._
- **Why does `AppProperties` connect `DeviceIngestService` to `steps`, `org.springframework.security.core.Authentication`, `PoleRepo`, `golden.py`, `numpy`, `app_state_test.dart`, `Type`, `DatabaseUrlEnvironment.java`, `TelemetryTimeTest`, `infu`, `.tick`, `spring`, `analysis_options.yaml`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `instant` be split into smaller, more focused modules?**
  _Cohesion score 0.07529411764705882 - nodes in this community are weakly interconnected._