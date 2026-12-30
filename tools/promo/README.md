# 제품 소개 영상 만들기 (`docs/media/infutech-intro.mp4`, 약 1분 52초)

실제 서비스를 로컬에서 띄워 그대로 녹화한다 — 서버 · DB · 시뮬레이터 보드(실제 엣지 CNN) · 대시보드 · 환자 앱, 시연 환자 2명.

```bash
# 1) 서버: HTTPS 장치 수신 + 환자 2명 시드 (변경 임박 알림은 촬영용으로 3분)
cd server && DB_URL=jdbc:postgresql://localhost:5432/infu_video MQTT_ENABLED=false SEED_PATIENTS=2 \
  DEVICE_INGEST_ENABLED=true DEVICE_KEY=<로컬 테스트 키> DEVICE_TELEMETRY_SEC=2 INFU_ALERTS_CHANGESOONMIN=3 \
  java -jar build/libs/infu-retro-server-1.0.0.jar
# 2) 보드 2대 (HTTPS), 시작 잔량 지정
cd simulator && python sim.py --http http://localhost:8081 --key <로컬 테스트 키> --speed 3 --scenario none \
  --poles IVP-3A-01 IVP-3A-02 --fill IVP-3A-01:1=0.64 --fill IVP-3A-01:2=0.95 --fill IVP-3A-02:1=0.71
# 3) 대시보드 · 환자 앱 · 장면 페이지
cd web && API_URL=http://localhost:8081 npx vite --port 5175
cd app/build/web && python -m http.server 3000
cd tools/promo/scenes && python -m http.server 8800
# 4) 대시보드(N1001)와 앱(010-1000-0002)에 한 번 로그인해 state.json 저장 후 녹화
node record.cjs     # raw/*.webm → ffmpeg 로 1920×1080 mp4
```

제품 장면은 그린 그림이 아니라 발표 자료의 실제 자료를 쓴다 (`scenes/product_*`):
`product_photo.jpg`(폴대에 장착한 실제 제품 사진) · `product_render.webm`(하우징 3D 설계 렌더) · `product_live.webm`(실제 시연 촬영).
이 두 장면만 바꿀 때는 전체를 다시 찍지 않고 `device.html` · `live.html`만 녹화해 ffmpeg로 기존 영상의 해당 구간에 이어 붙이면 된다.

장면: 제목 → 문제 → 제품(실제 사진 → 3D 설계 렌더) → 실제 시연(폴대에 끼우고 수액백 걸기) → 병동 현황 → 급속 주입 발생 · 경보 → 상세 · AI 근거 · 확인 → 환자 앱 호출 → 호출 수신 → 통계 → 마무리.
