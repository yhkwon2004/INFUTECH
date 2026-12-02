# Graph Report - infutech  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1387 nodes · 3128 edges · 78 communities (58 shown, 20 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 187 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0264d0ae`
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
- .prescribe
- codemap.yml
- InfusionController
- PatientsPage.tsx
- Pole
- .onEvent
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
- PolesPage.tsx
- status_card.dart
- core.py
- InfuServerApplication.java
- vercel.json
- web_button_web.dart
- AuthController.java
- analysis_options.yaml
- widget_test.dart
- google
- SocialAccount
- AlertItem.tsx
- PatientStatus
- build.gradle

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

## Communities (78 total, 20 thin omitted)

### Community 0 - "AuthController"
Cohesion: 0.06
Nodes (42): batteryPct(), CmdMsg, buf, EvtMsg, buf, flushEvents(), handleCmd(), loadConfig() (+34 more)

### Community 1 - "infu_pole.ino"
Cohesion: 0.06
Nodes (11): Bed, DeviceToken, Role, HEAD, NURSE, Pole, Room, Ward (+3 more)

### Community 2 - "InfusionController.java"
Cohesion: 0.06
Nodes (4): JwtService, SecurityConfig, WebSocketConfig, ChannelInterceptor

### Community 3 - "server.ts"
Cohesion: 0.05
Nodes (25): Alert, Severity, EMERGENCY, INFO, WARNING, Status, ACKED, OPEN (+17 more)

### Community 4 - "MqttGateway"
Cohesion: 0.08
Nodes (45): active(), Alert, alerts, alertView(), Bed, bedOf(), beds, bedView() (+37 more)

### Community 5 - "WardService"
Cohesion: 0.09
Nodes (5): Google, Jwt, GoogleTokenVerifier, GoogleUser, GoogleTokenVerifierTest

### Community 6 - "WebSocketConfig.java"
Cohesion: 0.05
Nodes (30): api, _apply, AppState, banner, callNurse, cancelPendingGoogle, dismissBanner, dispose (+22 more)

### Community 7 - "org.springframework.data.jpa.repository.JpaRepository"
Cohesion: 0.08
Nodes (5): AppProperties, Mqtt, Push, EmbeddedBroker, MqttGateway

### Community 8 - "app_state.dart"
Cohesion: 0.06
Nodes (27): Api, ApiException, base, body, callNurse, code, _defaultBase, googleClientId (+19 more)

### Community 9 - "api.dart"
Cohesion: 0.11
Nodes (21): ApiError, DEMO, DemoChooser(), GoogleBrandButton(), GoogleButton(), LABEL, loadScript(), Text (+13 more)

### Community 10 - "org.springframework.security.core.Authentication"
Cohesion: 0.21
Nodes (20): react, react-router-dom, api(), del(), App(), Card(), CardTitle(), Empty() (+12 more)

### Community 11 - ".bedView"
Cohesion: 0.18
Nodes (10): AlertRepo, BedRepo, InfusionRepo, NurseRepo, WardRepo, DemoSeeder, WardService, NurseController (+2 more)

### Community 12 - "package.json"
Cohesion: 0.10
Nodes (25): tailwindcss, @tailwindcss/vite, @types/node, @types/react, @types/react-dom, typescript, vite, @vitejs/plugin-react (+17 more)

### Community 13 - "store.ts"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+15 more)

### Community 14 - "live.ts"
Cohesion: 0.08
Nodes (16): active, color, createdAt, deviceOnline, dripSet, etaAt, flowMlh, id (+8 more)

### Community 15 - "BedDrawer.tsx"
Cohesion: 0.09
Nodes (22): dependencies, flutter, google_sign_in, google_sign_in_web, http, intl, shared_preferences, stomp_dart_client (+14 more)

### Community 16 - "models.dart"
Cohesion: 0.18
Nodes (3): SampleRepo, CnnModel, DeviceIngestService

### Community 17 - "Channel"
Cohesion: 0.18
Nodes (19): BedCard(), InfusionPanel(), Probs(), Inf, clock(), COLOR, eta(), LABEL (+11 more)

### Community 18 - "pubspec.yaml"
Cohesion: 0.10
Nodes (15): Ads1232, a0_, acc_, AVG, blk_, Block, n, v (+7 more)

### Community 19 - "Ads1232"
Cohesion: 0.16
Nodes (3): MeController, TokenReq, BindReq

### Community 20 - "dataset.py"
Cohesion: 0.15
Nodes (4): run(), Channel, Output, windows()

### Community 21 - ".prescribe"
Cohesion: 0.25
Nodes (16): AdmitModal(), save(), BedDrawer(), PrescribeModal(), save(), PRESETS, Btn(), Field() (+8 more)

### Community 23 - "codemap.yml"
Cohesion: 0.21
Nodes (10): cases(), main(), make_sequence(), bump_wave(), channel_signal(), ChannelSpec, drops(), Event (+2 more)

### Community 24 - "InfusionController"
Cohesion: 0.17
Nodes (6): Nurse, Patient, AuthController, GoogleLogin, NurseLogin, PatientLogin

### Community 25 - "PatientsPage.tsx"
Cohesion: 0.23
Nodes (3): InfusionRecord, InfusionService, PrescribeReq

### Community 26 - "Pole"
Cohesion: 0.19
Nodes (6): InfusionController, NoteReq, RateReq, InfusionView, RecordView, SamplePoint

### Community 27 - ".onEvent"
Cohesion: 0.21
Nodes (19): alert, alert_device_event, alert_open, bed, device_token, infusion, infusion_active, infusion_patient (+11 more)

### Community 30 - "Alert"
Cohesion: 0.17
Nodes (5): arr(), cfloat(), main(), inject(), run()

### Community 31 - ".overview"
Cohesion: 0.23
Nodes (11): confusion(), ece(), fast_forward(), fit_temperature(), forward(), im2col(), init(), loss_grads() (+3 more)

### Community 32 - "google_auth.dart"
Cohesion: 0.12
Nodes (11): canUseOwnButton, credentials, _errors, GoogleAuth, init, instance, _iosClientId, ready (+3 more)

### Community 33 - "App.tsx"
Cohesion: 0.38
Nodes (7): Alerts, PatientRepo, PoleRepo, RecordRepo, AlertService, Broadcaster, RuleEngine

### Community 34 - "instant"
Cohesion: 0.22
Nodes (14): Views, AlertView, BedView, Color, EMPTY, GRAY, GREEN, ORANGE (+6 more)

### Community 35 - "login_screen.dart"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 37 - "Views"
Cohesion: 0.14
Nodes (12): AppColors, bg, critical, gradientEnd, gradientStart, normal, of, offline (+4 more)

### Community 38 - "compilerOptions"
Cohesion: 0.15
Nodes (8): MediPoleApp, build, GoogleBrandButton, GoogleButton, label, HomeScreen, MedicationInfoCard, StatusCard

### Community 39 - "colors.dart"
Cohesion: 0.15
Nodes (11): build, _build, _busy, createState, _err, LoginScreen, _LoginScreenState, _phone (+3 more)

### Community 40 - "google_button.dart"
Cohesion: 0.23
Nodes (7): connectLive(), alarm(), beep(), WardState, AlertView, BedView, Overview

### Community 41 - "call_nurse_button.dart"
Cohesion: 0.18
Nodes (3): build, _build, showAccountSheet

### Community 42 - ".raise"
Cohesion: 0.26
Nodes (3): log(), Pole, on_connect()

### Community 45 - "Patient"
Cohesion: 0.15
Nodes (13): lucide-react, react-dom, recharts, @stomp/stompjs, zustand, dependencies, lucide-react@^0.460.0, react@^19.0.0 (+5 more)

### Community 47 - "Infusion"
Cohesion: 0.17
Nodes (7): Infusion, Status, COMPLETED, PAUSED, PRESCRIBED, RUNNING, STOPPED

### Community 48 - "spring"
Cohesion: 0.33
Nodes (4): SocialAccount, Provider, GOOGLE, SocialAccountRepo

### Community 49 - "PoleController"
Cohesion: 0.27
Nodes (4): build(), main(), report(), scenario_eval()

### Community 50 - "main.dart"
Cohesion: 0.18
Nodes (11): password, url, username, enabled, default-property-inclusion, serialization.write-dates-as-timestamps, spring, application.name (+3 more)

### Community 51 - "train.py"
Cohesion: 0.25
Nodes (9): post(), act(), PolesPage(), bind(), load(), Row, link(), muteAll() (+1 more)

### Community 52 - "ApiExceptionHandler.java"
Cohesion: 0.22
Nodes (4): appState, build, initializeDateFormatting, main

### Community 53 - "infu"
Cohesion: 0.25
Nodes (7): build, _busy, _calledAt, CallNurseButton, _CallNurseButtonState, createState, _press

### Community 56 - "application.yml"
Cohesion: 0.22
Nodes (9): infu, cors-origins, jwt, model-path, push, seed-demo, secret, ttl-hours (+1 more)

### Community 57 - "alerts"
Cohesion: 0.33
Nodes (6): AI_LABEL, AiLine(), AlertItem(), STYLE, Pattern(), ago()

### Community 58 - "mqtt"
Cohesion: 0.25
Nodes (5): build, FriendlyHeader, live, onAccount, s

### Community 59 - "PolesPage.tsx"
Cohesion: 0.25
Nodes (6): build, friendlyEta, friendlyPhase, inf, m, s

### Community 61 - "core.py"
Cohesion: 0.25
Nodes (7): logging.level, io.moquette, io.moquette.broker.metrics, management, endpoints.web.exposure.include, server, port

### Community 62 - "InfuServerApplication.java"
Cohesion: 0.25
Nodes (8): battery-low-pct, change-soon-min, escalate-after-sec, offline-after-sec, rate-deviation-pct, rate-deviation-sec, renotify-every-sec, alerts

### Community 63 - "vercel.json"
Cohesion: 0.25
Nodes (8): mqtt, client-id, embedded-broker, embedded-port, password, topic-prefix, url, username

### Community 65 - "AuthController.java"
Cohesion: 0.29
Nodes (6): buildCommand, framework, installCommand, outputDirectory, rewrites, $schema

### Community 70 - "SocialAccount"
Cohesion: 0.50
Nodes (3): analyzer, exclude, include

### Community 72 - "PatientStatus"
Cohesion: 0.50
Nodes (4): hibernate.ddl-auto, open-in-view, properties.hibernate.jdbc.time_zone, jpa

### Community 73 - "build.gradle"
Cohesion: 0.67
Nodes (3): client-id, jwk-set-uri, google

## Knowledge Gaps
- **178 isolated node(s):** `buf`, `buf`, `HEAD`, `NURSE`, `GRAPHIFY_BACKEND` (+173 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 534 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WardService` connect `.bedView` to `App.tsx`, `server.ts`, `TelemetrySample`, `org.springframework.data.jpa.repository.JpaRepository`, `org.springframework.transaction.annotation.Transactional`, `status_card.dart`, `Ads1232`, `V1__init.sql`, `InfusionController`, `Pole`, `sim.py`, `numpy`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **What connects `buf`, `buf`, `HEAD` to the rest of the system?**
  _178 weakly-connected nodes found - possible missing edges._
- **Should `AuthController` be split into smaller, more focused modules?**
  _Cohesion score 0.05837173579109063 - nodes in this community are weakly interconnected._
- **Why does `Alert` connect `server.ts` to `infu_pole.ino`, `App.tsx`, `jpa`, `.bedView`, `V1__init.sql`, `numpy`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `infu_pole.ino` be split into smaller, more focused modules?**
  _Cohesion score 0.05706214689265537 - nodes in this community are weakly interconnected._
- **Why does `Type` connect `server.ts` to `models.dart`, `Ads1232`, `AlertService`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `InfusionController.java` be split into smaller, more focused modules?**
  _Cohesion score 0.05520614954577219 - nodes in this community are weakly interconnected._