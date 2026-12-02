# Graph Report - INFUTECH  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1388 nodes · 3129 edges · 75 communities (59 shown, 16 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 187 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f43cb423`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- org.springframework.security.core.Authentication
- infu_pole.ino
- WebSocketConfig.java
- server.ts
- InfusionController
- GoogleTokenVerifierTest.java
- app_state.dart
- package.json
- api.dart
- AlertService
- MqttGateway
- store.ts
- org.springframework.data.jpa.repository.JpaRepository
- WardService
- codemap.yml
- models.dart
- pubspec.yaml
- Ads1232
- Channel
- BedDrawer.tsx
- dataset.py
- .bedOfPatient
- App.tsx
- V1__init.sql
- AlertController
- sim.py
- numpy
- Type
- GoogleButton.tsx
- google_auth.dart
- .run
- ui.tsx
- PoleRepo
- .overview
- Views
- compilerOptions
- colors.dart
- google_button.dart
- login_screen.dart
- WardPage.tsx
- home_screen.dart
- Pole
- DeviceTokenRepo
- MeController
- train.py
- .raise
- Alert
- Infusion
- spring
- api
- main.dart
- call_nurse_button.dart
- TelemetrySample
- infu
- friendly_header.dart
- status_card.dart
- application.yml
- alerts
- mqtt
- vercel.json
- InfuServerApplication.java
- web_button_web.dart
- core.py
- BagPhysics
- AlertItem.tsx
- analysis_options.yaml
- widget_test.dart
- jpa
- google

## God Nodes (most connected - your core abstractions)
1. `WardService` - 43 edges
2. `AlertService` - 35 edges
3. `InfusionService` - 32 edges
4. `MqttGateway` - 30 edges
5. `PatientRepo` - 29 edges
6. `AlertRepo` - 27 edges
7. `InfusionRepo` - 27 edges
8. `AppProperties` - 27 edges
9. `Broadcaster` - 25 edges
10. `PoleRepo` - 25 edges

## Surprising Connections (you probably didn't know these)
- `Pole` --uses--> `Channel`  [INFERRED]
  simulator/sim.py → ml/infu/core.py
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

## Communities (75 total, 16 thin omitted)

### Community 0 - "org.springframework.security.core.Authentication"
Cohesion: 0.06
Nodes (12): CurrentUser, Nurse, Patient, SocialAccount, Provider, GOOGLE, SocialAccountRepo, AuthController (+4 more)

### Community 1 - "infu_pole.ino"
Cohesion: 0.06
Nodes (42): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), loadConfig() (+34 more)

### Community 2 - "WebSocketConfig.java"
Cohesion: 0.06
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 3 - "server.ts"
Cohesion: 0.08
Nodes (44): active(), alerts, alertView(), Bed, bedOf(), beds, bedView(), Ctx (+36 more)

### Community 4 - "InfusionController"
Cohesion: 0.08
Nodes (9): InfusionRecord, PrescribeReq, ApiExceptionHandler, InfusionController, NoteReq, RateReq, InfusionView, RecordView (+1 more)

### Community 5 - "GoogleTokenVerifierTest.java"
Cohesion: 0.09
Nodes (5): Google, Jwt, GoogleTokenVerifier, GoogleUser, GoogleTokenVerifierTest

### Community 6 - "app_state.dart"
Cohesion: 0.05
Nodes (30): api, _apply, AppState, banner, callNurse, cancelPendingGoogle, dismissBanner, dispose (+22 more)

### Community 7 - "package.json"
Cohesion: 0.07
Nodes (35): react-dom, @stomp/stompjs, tailwindcss, @tailwindcss/vite, @types/node, @types/react, @types/react-dom, typescript (+27 more)

### Community 8 - "api.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 9 - "AlertService"
Cohesion: 0.17
Nodes (16): AppProperties, Alerts, Push, InfusionRepo, NurseRepo, PatientRepo, RecordRepo, SampleRepo (+8 more)

### Community 10 - "MqttGateway"
Cohesion: 0.08
Nodes (3): Mqtt, EmbeddedBroker, MqttGateway

### Community 11 - "store.ts"
Cohesion: 0.09
Nodes (21): Alert, Inf, muteAll(), AuthState, NO_BEDS, recount(), SEV, sortAlerts() (+13 more)

### Community 12 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.14
Nodes (4): Bed, Room, BedRepo, RoomRepo

### Community 13 - "WardService"
Cohesion: 0.13
Nodes (4): AlertRepo, CnnModel, WardService, WardController

### Community 14 - "codemap.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 15 - "models.dart"
Cohesion: 0.08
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
Nodes (17): recharts, recharts@^2.13.0, BedCard(), InfusionPanel(), Probs(), PrescribeModal(), save(), PRESETS (+9 more)

### Community 20 - "dataset.py"
Cohesion: 0.21
Nodes (10): cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 22 - "App.tsx"
Cohesion: 0.21
Nodes (13): react-router-dom, del(), DEMO, App(), Layout(), NAV, connectLive(), disconnectLive() (+5 more)

### Community 23 - "V1__init.sql"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 24 - "AlertController"
Cohesion: 0.19
Nodes (3): AlertController, AssignReq, SnoozeReq

### Community 25 - "sim.py"
Cohesion: 0.17
Nodes (5): arr(), cfloat(), main(), inject(), run()

### Community 26 - "numpy"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 27 - "Type"
Cohesion: 0.11
Nodes (17): Severity, EMERGENCY, INFO, WARNING, Type, BAG_CHANGED, BATTERY_LOW, CHANGE_SOON (+9 more)

### Community 28 - "GoogleButton.tsx"
Cohesion: 0.15
Nodes (14): ApiError, DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text, Window (+6 more)

### Community 29 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 30 - ".run"
Cohesion: 0.12
Nodes (5): Role, HEAD, NURSE, Ward, WardRepo

### Community 31 - "ui.tsx"
Cohesion: 0.31
Nodes (13): lucide-react, react, Btn(), Card(), CardTitle(), Empty(), PageHeader(), AlertsPage() (+5 more)

### Community 32 - "PoleRepo"
Cohesion: 0.17
Nodes (4): Pole, PoleRepo, PoleController, BuzzerReq

### Community 34 - "Views"
Cohesion: 0.22
Nodes (14): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+6 more)

### Community 35 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 36 - "colors.dart"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 37 - "google_button.dart"
Cohesion: 0.15
Nodes (8): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, MedicationInfoCard, StatusCard

### Community 38 - "login_screen.dart"
Cohesion: 0.15
Nodes (11): build, _build, _busy, createState, _err, LoginScreen, _LoginScreenState, _phone (+3 more)

### Community 40 - "WardPage.tsx"
Cohesion: 0.37
Nodes (10): AdmitModal(), save(), AlertItem(), BedDrawer(), age(), refresh(), PatientsPage(), Kpi() (+2 more)

### Community 41 - "home_screen.dart"
Cohesion: 0.18
Nodes (3): build, _build, showAccountSheet

### Community 42 - "Pole"
Cohesion: 0.26
Nodes (3): log(), Pole, on_connect()

### Community 44 - "DeviceTokenRepo"
Cohesion: 0.32
Nodes (3): DeviceToken, DeviceTokenRepo, PushService

### Community 46 - "train.py"
Cohesion: 0.27
Nodes (4): build(), main(), report(), scenario_eval()

### Community 48 - "Alert"
Cohesion: 0.18
Nodes (5): Alert, Status, ACKED, OPEN, RESOLVED

### Community 49 - "Infusion"
Cohesion: 0.18
Nodes (7): Infusion, Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 50 - "spring"
Cohesion: 0.18
Nodes (11): password, url, username, enabled, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+3 more)

### Community 51 - "api"
Cohesion: 0.31
Nodes (10): api(), post(), act(), ago(), PolesPage(), bind(), load(), Row (+2 more)

### Community 52 - "main.dart"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 53 - "call_nurse_button.dart"
Cohesion: 0.25
Nodes (7): build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState, _press

### Community 55 - "infu"
Cohesion: 0.22
Nodes (9): infu, cors-origins, jwt, model-path, push, seed-demo, secret, ttl-hours (+1 more)

### Community 56 - "friendly_header.dart"
Cohesion: 0.25
Nodes (5): build, FriendlyHeader, live, onAccount, s

### Community 57 - "status_card.dart"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 58 - "application.yml"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 59 - "alerts"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 60 - "mqtt"
Cohesion: 0.25
Nodes (8): mqtt, client-id, embedded-broker, embedded-port, password, topic-prefix, url, username

### Community 61 - "vercel.json"
Cohesion: 0.25
Nodes (7): buildCommand, framework, ignoreCommand, installCommand, outputDirectory, rewrites, $schema

### Community 66 - "AlertItem.tsx"
Cohesion: 0.47
Nodes (4): AI_LABEL, AiLine(), STYLE, Pattern()

### Community 67 - "analysis_options.yaml"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 69 - "jpa"
Cohesion: 0.50
Nodes (4): hibernate.ddl-auto, open-in-view, properties.hibernate.jdbc.time_zone, jpa

### Community 70 - "google"
Cohesion: 0.67
Nodes (3): client-id, jwk-set-uri, google

## Knowledge Gaps
- **178 isolated node(s):** `GOOGLE`, `buf`, `buf`, `GRAPHIFY_BACKEND`, `GRAPHIFY_QUERY_LOG_DISABLE` (+173 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 535 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `WardService` to `org.springframework.security.core.Authentication`, `PoleRepo`, `.overview`, `InfusionController`, `.bedView`, `AlertService`, `MqttGateway`, `org.springframework.data.jpa.repository.JpaRepository`, `MeController`, `.bedOfPatient`, `AlertController`, `.run`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **What connects `GOOGLE`, `buf`, `buf` to the rest of the system?**
  _178 weakly-connected nodes found - possible missing edges._
- **Should `org.springframework.security.core.Authentication` be split into smaller, more focused modules?**
  _Cohesion score 0.056175047338523035 - nodes in this community are weakly interconnected._
- **Why does `RecordRepo` connect `AlertService` to `org.springframework.security.core.Authentication`, `WardService`, `org.springframework.data.jpa.repository.JpaRepository`, `InfusionController`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05837173579109063 - nodes in this community are weakly interconnected._
- **Why does `AppProperties` connect `AlertService` to `org.springframework.security.core.Authentication`, `WebSocketConfig.java`, `GoogleTokenVerifierTest.java`, `MqttGateway`, `WardService`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `WebSocketConfig.java` be split into smaller, more focused modules?**
  _Cohesion score 0.05520614954577219 - nodes in this community are weakly interconnected._