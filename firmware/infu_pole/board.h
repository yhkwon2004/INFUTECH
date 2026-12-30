// INFU RETRO 4채널 보드 핀 배치 (보고서 '회로도 구성'과 같음)
// 모듈: ESP32-S3-WROOM-2-N32R16V (Octal 플래시 32 MB + Octal PSRAM 16 MB)
//   · GPIO 33~37 은 모듈 내부 Octal SPI 가 쓰므로 보드에서 쓸 수 없다 (아래 핀은 모두 1~15 범위).
//   · GPIO 0 · 3 · 45 · 46 은 부팅 스트랩 핀, 19 · 20 은 USB D− · D+ (USB-C 시리얼 · 업로드).
//   · 배터리 전압은 ADC1(GPIO 1)로 읽는다 — ADC2 는 Wi-Fi 동작 중에 쓸 수 없다.
#pragma once

// ADS1232 ×2 — 각 칩이 갈고리 2개를 맡는다 (U1: CH1·CH2, U2: CH3·CH4)
#define PIN_U1_DOUT   4
#define PIN_U1_SCLK   5
#define PIN_U2_DOUT   6
#define PIN_U2_SCLK   7
#define PIN_U1_A0     8
#define PIN_U2_A0     9
#define PIN_U1_PDWN  10
#define PIN_U2_PDWN  11
#define PIN_ADS_SPEED 12     // HIGH = 80 SPS (채널 전환용), LOW = 10 SPS

#define PIN_BUZZER   13      // 2N7002 게이트
// 부저 종류: 0 = 능동 부저(전압만 주면 울림), 그 밖의 값 = 수동 부저 구동 주파수 [Hz] (예: 2700)
#define BUZZER_PASSIVE_HZ 0
#define PIN_CHG_N    14      // BQ24074 /CHG  (LOW = 충전 중)
#define PIN_PGOOD_N  15      // BQ24074 /PGOOD (LOW = 외부 전원 정상)
#define PIN_VBAT      1      // ADC1_CH0, 470k/100k 분압
#define VBAT_DIVIDER (570.0f / 100.0f)

// 선택: 침상 호출 버튼 (보드에 없으면 -1). 확장 커넥터에 달 경우 핀 번호를 넣는다.
#define PIN_CALL_BTN (-1)

#define N_CH 4
