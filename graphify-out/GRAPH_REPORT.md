# Graph Report - INFUTECH  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1778 nodes · 3822 edges · 131 communities (70 shown, 61 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 228 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7b245c2b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- infu_pole.ino
- server.ts
- instant
- JwtService
- WardService
- steps
- steps
- api.ts
- AppProperties
- app_state.dart
- GoogleTokenVerifierTest.java
- org.springframework.data.jpa.repository.JpaRepository
- api.dart
- org.springframework.security.core.Authentication
- org.springframework.transaction.annotation.Transactional
- MqttGateway
- numpy
- web/package.json
- PatientsPage.tsx
- .of
- BedDrawer.tsx
- store.ts
- Channel
- codemap.yml
- dependencies
- models.dart
- Ads1232
- sim.py
- .prescribe
- Type
- build_traces.py
- InfusionController
- V1__init.sql
- golden.py
- DemoSeeder
- App.tsx
- Layout.tsx
- DatabaseUrlEnvironment.java
- Pole
- google_auth.dart
- dashboard-app/package.json
- keepalive.yml
- google_button.dart
- login_screen.dart
- AlertService
- Views
- compilerOptions
- colors.dart
- status_card.dart
- infu
- PatientLive.tsx
- call_nurse_button.dart
- .admit
- record.cjs
- dependencies
- ExampleInstrumentedTest.java
- GoogleButton.tsx
- notify.dart
- TelemetrySample
- main
- .raise
- spring
- ApiExceptionHandler.java
- make_icons.py
- mqtt
- web/vercel.json
- main.dart
- home_screen.dart
- Nurse
- application.yml
- alerts
- datasource
- Status
- web_button_web.dart
- core.py
- Alert
- jpa
- PolesPage
- analysis_options.yaml
- widget_test.dart
- Status
- device
- V3__serverless.sql
- com.getcapacitor.BridgeActivity
- server/vercel.json
- AppState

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
- `Pole` --uses--> `PoleGuard`  [INFERRED]
  simulator/sim.py → ml/infu/core.py
- `DemoPanel()` --calls--> `Play`  [EXTRACTED]
  web/src/components/DemoPanel.tsx → web/src/demo/server.ts
- `Alert` --inherits--> `AlertView`  [EXTRACTED]
  web/src/demo/server.ts → web/src/types.ts
- `main()` --uses--> `Channel`  [INFERRED]
  ml/golden.py → ml/infu/core.py

## Import Cycles
- None detected.

## Communities (131 total, 61 thin omitted)

### Community 0 - "infu_pole.ino"
Cohesion: 0.05
Nodes (60): batteryPct(), buzzerWrite(), CmdMsg, buf, fleet, EvtMsg, buf, flushEvents() (+52 more)

### Community 1 - "server.ts"
Cohesion: 0.06
Nodes (56): active(), Alert, alerts, alertView(), Anomaly, Bed, bedOf(), beds (+48 more)

### Community 2 - "instant"
Cohesion: 0.09
Nodes (3): CurrentUser, Infusion, Patient

### Community 3 - "JwtService"
Cohesion: 0.07
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 4 - "WardService"
Cohesion: 0.14
Nodes (16): AlertRepo, BedRepo, InfusionRepo, NurseRepo, PatientRepo, PoleRepo, RecordRepo, Broadcaster (+8 more)

### Community 5 - "steps"
Cohesion: 0.05
Nodes (38): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+30 more)

### Community 6 - "steps"
Cohesion: 0.05
Nodes (39): defaults, runs-on, steps, concurrency, cancel-in-progress, group, run, ALIAS (+31 more)

### Community 7 - "api.ts"
Cohesion: 0.14
Nodes (29): lucide-react, api(), ApiError, del(), post(), AI_LABEL, AiLine(), AlertItem() (+21 more)

### Community 8 - "AppProperties"
Cohesion: 0.10
Nodes (8): AppProperties, Device, Push, CnnModel, DeviceCommandQueue, DeviceIngestService, DeviceKeyService, DeviceController

### Community 9 - "app_state.dart"
Cohesion: 0.05
Nodes (30): api, _apply, banner, callNurse, cancelPendingGoogle, _diffNotices, dismissBanner, dispose (+22 more)

### Community 10 - "GoogleTokenVerifierTest.java"
Cohesion: 0.10
Nodes (5): Google, Jwt, GoogleTokenVerifier, GoogleUser, GoogleTokenVerifierTest

### Community 11 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.10
Nodes (6): Bed, DeviceToken, Room, DeviceTokenRepo, RoomRepo, SampleRepo

### Community 12 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 13 - "org.springframework.security.core.Authentication"
Cohesion: 0.10
Nodes (5): Pole, MeController, TokenReq, BindReq, CreateReq

### Community 14 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.13
Nodes (9): SocialAccount, Provider, GOOGLE, SocialAccountRepo, AuthController, GoogleLogin, NurseLogin, PasswordChange (+1 more)

### Community 16 - "MqttGateway"
Cohesion: 0.09
Nodes (3): Mqtt, EmbeddedBroker, MqttGateway

### Community 17 - "numpy"
Cohesion: 0.16
Nodes (15): build(), confusion(), dequantize(), ece(), fast_forward(), fit_temperature(), forward(), im2col() (+7 more)

### Community 18 - "web/package.json"
Cohesion: 0.10
Nodes (27): tailwindcss, @tailwindcss/vite, @types/node, @types/qrcode, @types/react, @types/react-dom, typescript, vite (+19 more)

### Community 19 - "PatientsPage.tsx"
Cohesion: 0.19
Nodes (20): qrcode, AdmitModal(), save(), AppQr(), BedDrawer(), reload(), Link, PatientQr() (+12 more)

### Community 20 - ".of"
Cohesion: 0.11
Nodes (5): AlertController, AssignReq, SnoozeReq, NurseView, Workload

### Community 21 - "BedDrawer.tsx"
Cohesion: 0.16
Nodes (22): BedCard(), InfusionPanel(), Probs(), Field(), Inf, clock(), COLOR, eta() (+14 more)

### Community 22 - "store.ts"
Cohesion: 0.13
Nodes (14): startDemo(), connectLive(), poll(), alarm(), beep(), AuthState, recount(), SEV (+6 more)

### Community 23 - "Channel"
Cohesion: 0.14
Nodes (5): run(), Channel, Output, windows(), scenario_eval()

### Community 24 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 25 - "dependencies"
Cohesion: 0.08
Nodes (23): dependencies, flutter, flutter_local_notifications, google_sign_in, google_sign_in_web, http, intl, shared_preferences (+15 more)

### Community 26 - "models.dart"
Cohesion: 0.09
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 27 - "Ads1232"
Cohesion: 0.09
Nodes (16): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+8 more)

### Community 28 - "sim.py"
Cohesion: 0.15
Nodes (6): HttpTransport, inject(), log(), run(), on_connect(), start_control()

### Community 30 - "Type"
Cohesion: 0.10
Nodes (20): Severity, EMERGENCY, INFO, WARNING, Type, BACKFLOW, BAG_CHANGED, BATTERY_LOW (+12 more)

### Community 32 - "build_traces.py"
Cohesion: 0.17
Nodes (9): arr(), cfloat(), main(), load(), main(), _rle(), roughness(), runs() (+1 more)

### Community 33 - "InfusionController"
Cohesion: 0.19
Nodes (7): PrescribeReq, InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 34 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 35 - "golden.py"
Cohesion: 0.22
Nodes (9): cases(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event, random_spec() (+1 more)

### Community 36 - "DemoSeeder"
Cohesion: 0.18
Nodes (3): Ward, WardRepo, DemoSeeder

### Community 37 - "App.tsx"
Cohesion: 0.21
Nodes (13): react, react-router-dom, App(), disconnectLive(), AppDownload(), Info, KINDS, Login() (+5 more)

### Community 38 - "Layout.tsx"
Cohesion: 0.23
Nodes (12): DemoPanel(), Layout(), NAV, PcCard(), askNotify(), emit(), installed(), InstallEvent (+4 more)

### Community 41 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 42 - "dashboard-app/package.json"
Cohesion: 0.15
Nodes (15): dependencies, @capacitor/android@^8.0.0, @capacitor/core@^8.0.0, description, devDependencies, @capacitor/cli@^8.0.0, name, private (+7 more)

### Community 43 - "keepalive.yml"
Cohesion: 0.12
Nodes (15): SERVER, jobs, ping, name, on, schedule, workflow_dispatch, permissions (+7 more)

### Community 44 - "google_button.dart"
Cohesion: 0.14
Nodes (9): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, FriendlyHeader, MedicationInfoCard (+1 more)

### Community 45 - "login_screen.dart"
Cohesion: 0.15
Nodes (10): build, _build, _busy, createState, _err, _phone, _pin, _server (+2 more)

### Community 46 - "AlertService"
Cohesion: 0.29
Nodes (3): Alerts, AlertService, PushService

### Community 47 - "Views"
Cohesion: 0.22
Nodes (14): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+6 more)

### Community 48 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 49 - "colors.dart"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 50 - "status_card.dart"
Cohesion: 0.15
Nodes (9): build, live, onAccount, s, build, friendlyEta, friendlyPhase, inf (+1 more)

### Community 51 - "infu"
Cohesion: 0.14
Nodes (14): client-id, jwk-set-uri, infu, admin-password, cors-origins, google, jwt, model-path (+6 more)

### Community 52 - "PatientLive.tsx"
Cohesion: 0.22
Nodes (11): ago(), call(), DOT, endsAt(), friendly(), Note, PatientLive(), Ring() (+3 more)

### Community 53 - "call_nurse_button.dart"
Cohesion: 0.18
Nodes (9): LoginScreen, _LoginScreenState, build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState (+1 more)

### Community 55 - "record.cjs"
Cohesion: 0.15
Nodes (4): { chromium }, marks, { spawnSync }, T0

### Community 56 - "dependencies"
Cohesion: 0.15
Nodes (13): react-dom, recharts, @stomp/stompjs, zustand, dependencies, lucide-react@^0.460.0, qrcode@^1.5.4, react@^19.0.0 (+5 more)

### Community 58 - "GoogleButton.tsx"
Cohesion: 0.21
Nodes (9): DEMO, DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text, Window (+1 more)

### Community 59 - "notify.dart"
Cohesion: 0.18
Nodes (7): _id, init, instance, Notify, _plugin, _ready, show

### Community 61 - "main"
Cohesion: 0.22
Nodes (3): main(), pole_cases(), PoleGuard

### Community 63 - "spring"
Cohesion: 0.20
Nodes (10): create-schemas, default-schema, enabled, schemas, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+2 more)

### Community 65 - "make_icons.py"
Cohesion: 0.28
Nodes (4): icon(), load_mark(), main(), save()

### Community 66 - "mqtt"
Cohesion: 0.22
Nodes (9): mqtt, client-id, embedded-broker, embedded-port, enabled, password, topic-prefix, url (+1 more)

### Community 67 - "web/vercel.json"
Cohesion: 0.22
Nodes (8): buildCommand, framework, headers, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 68 - "main.dart"
Cohesion: 0.25
Nodes (3): appState, build, main

### Community 70 - "Nurse"
Cohesion: 0.29
Nodes (4): Nurse, Role, HEAD, NURSE

### Community 71 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 72 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 73 - "datasource"
Cohesion: 0.25
Nodes (8): hikari, password, url, username, maximum-pool-size, minimum-idle, schema, datasource

### Community 74 - "Status"
Cohesion: 0.29
Nodes (6): Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 78 - "jpa"
Cohesion: 0.40
Nodes (5): hibernate.ddl-auto, open-in-view, properties.hibernate.default_schema, properties.hibernate.jdbc.time_zone, jpa

### Community 79 - "PolesPage"
Cohesion: 0.70
Nodes (5): PolesPage(), bind(), create(), issue(), load()

### Community 80 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 82 - "Status"
Cohesion: 0.50
Nodes (4): Status, ACKED, OPEN, RESOLVED

### Community 83 - "device"
Cohesion: 0.50
Nodes (4): ingest-enabled, key, telemetry-sec, device

### Community 84 - "V3__serverless.sql"
Cohesion: 0.67
Nodes (3): app_secret, device_command, device_command_pending

## Knowledge Gaps
- **189 isolated node(s):** `buf`, `fleet`, `buf`, `Api`, `base` (+184 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 732 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **61 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `instant`, `AppProperties`, `org.springframework.security.core.Authentication`, `org.springframework.transaction.annotation.Transactional`, `.bedView`, `MqttGateway`, `.of`, `InfusionController`, `DemoSeeder`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **What connects `buf`, `fleet`, `buf` to the rest of the system?**
  _189 weakly-connected nodes found - possible missing edges._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05201292976785189 - nodes in this community are weakly interconnected._
- **Why does `Views` connect `Views` to `instant`, `WardService`, `.of`, `InfusionController`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.057539682539682536 - nodes in this community are weakly interconnected._
- **Should `instant` be split into smaller, more focused modules?**
  _Cohesion score 0.09285714285714286 - nodes in this community are weakly interconnected._
- **Should `JwtService` be split into smaller, more focused modules?**
  _Cohesion score 0.06570048309178744 - nodes in this community are weakly interconnected._