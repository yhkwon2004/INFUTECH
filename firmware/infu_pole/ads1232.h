// ADS1232 24비트 ADC 드라이버 (비차단). 칩 하나가 A0로 두 채널을 번갈아 읽는다.
// 채널 전환 뒤 디지털 필터가 정착할 때까지 변환 SETTLE개를 버리고, AVG개를 평균해 한 블록을 만든다.
// 80 SPS 기준: (4 + 6) 변환 = 125 ms → 채널당 초당 4블록.
#pragma once
#include <Arduino.h>

class Ads1232 {
public:
  static constexpr int SETTLE = 4, AVG = 6, MAX_BLOCKS = 8;
  Ads1232(int dout, int sclk, int a0, int pdwn) : dout_(dout), sclk_(sclk), a0_(a0), pdwn_(pdwn) {}

  void begin() {
    pinMode(dout_, INPUT);
    pinMode(sclk_, OUTPUT); digitalWrite(sclk_, LOW);
    pinMode(a0_, OUTPUT);   digitalWrite(a0_, LOW);
    pinMode(pdwn_, OUTPUT);
    digitalWrite(pdwn_, LOW); delay(1); digitalWrite(pdwn_, HIGH);   // 리셋 후 기동
    sel_ = 0; n_ = 0; acc_ = 0;
  }

  // loop()에서 자주 부른다. 새 변환이 준비됐으면(DOUT LOW) 읽어서 블록에 쌓는다.
  void poll() {
    if (digitalRead(dout_) != LOW) return;
    int32_t v = read24();
    if (n_ >= SETTLE) acc_ += v;
    if (++n_ >= SETTLE + AVG) {
      Block &b = blk_[sel_];
      if (b.n < MAX_BLOCKS) b.v[b.n++] = (double)acc_ / AVG;
      sel_ ^= 1; digitalWrite(a0_, sel_); n_ = 0; acc_ = 0;
    }
  }

  // 1초마다: 지난 1초 블록들의 중앙값 (한두 블록의 충격·손 닿음에 강하다). 블록이 없으면 false.
  bool take(int ch, double &out) {
    Block &b = blk_[ch];
    if (b.n == 0) return false;
    double t[MAX_BLOCKS];
    for (int i = 0; i < b.n; i++) t[i] = b.v[i];
    for (int i = 1; i < b.n; i++) for (int j = i; j > 0 && t[j] < t[j - 1]; j--) { double x = t[j]; t[j] = t[j - 1]; t[j - 1] = x; }
    out = (b.n % 2) ? t[b.n / 2] : 0.5 * (t[b.n / 2 - 1] + t[b.n / 2]);
    b.n = 0;
    return true;
  }

private:
  struct Block { double v[MAX_BLOCKS]; int n = 0; };
  int dout_, sclk_, a0_, pdwn_;
  int sel_ = 0, n_ = 0;
  int64_t acc_ = 0;
  Block blk_[2];

  int32_t read24() {
    uint32_t v = 0;
    noInterrupts();
    for (int i = 0; i < 24; i++) {
      digitalWrite(sclk_, HIGH); delayMicroseconds(1);
      v = (v << 1) | (uint32_t)digitalRead(dout_);
      digitalWrite(sclk_, LOW); delayMicroseconds(1);
    }
    // 25번째 클럭: DOUT을 다음 변환 준비까지 HIGH로 올린다 (데이터시트 그림 'Data Retrieval')
    digitalWrite(sclk_, HIGH); delayMicroseconds(1); digitalWrite(sclk_, LOW);
    interrupts();
    if (v & 0x800000) v |= 0xFF000000;   // 부호 확장
    return (int32_t)v;
  }
};
