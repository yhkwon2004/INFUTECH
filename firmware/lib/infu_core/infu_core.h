/*
 * INFU RETRO 채널 처리 코어 — 하드웨어 독립 C (ESP32-S3 / PC 공용).
 *
 * ml/infu/core.py 와 같은 순서 · 같은 상수로 계산한다. PC에서
 * test/host/test_golden.c 가 Python이 만든 골든 벡터와 값을 비교한다.
 *
 *   z(1 Hz) → 이상치 게이트 → 칼만 → 단계(IDLE/SETTLING/CALIB/MONITOR)
 *           → m초 차분 유속 → s(t) → 16칸 링버퍼 → 4×4 CNN → 지속 확인 → 이벤트
 */
#ifndef INFU_CORE_H
#define INFU_CORE_H

#include <stdint.h>
#include <stdbool.h>

#ifdef __cplusplus
extern "C" {
#endif

/* ── 상수 (core.py 와 동일) ─────────────────────────────────────────── */
#define INFU_WINDOW        16
#define INFU_M_MAX         16
#define INFU_Q_PROC        1e-3
#define INFU_R_MEAS        1e-2
#define INFU_P_INIT        1.0
#define INFU_T_WARM        20
#define INFU_T_SETTLE      60
#define INFU_T_SETTLE_MAX  300
#define INFU_CALIB_DROPS   50.0
#define INFU_V_MIN         0.005
#define INFU_V_MAX         0.5
#define INFU_TAU           0.5
#define INFU_K_CONFIRM     3        /* 같은 이상 (K + m)회 연속 → ALARM (m: 차분 창) */
#define INFU_P_MIN_VOTE    0.9
#define INFU_HIST_LEN      64       /* 칼만 무게 기록 [s] — 물리 확인용 장기 유속 */
#define INFU_GATE_DROPS    10.0
#define INFU_T_WARM_RX     180
#define INFU_MIN_BAG_G     40.0
#define INFU_STEP_G        25.0
#define INFU_STEP_HOLD     5
#define INFU_FLOW_ALPHA    (1.0 / 30.0)
#define INFU_VN_ALPHA      (1.0 / 180.0)
#define INFU_VN_BOUND      0.3
#define INFU_DROPS_PER_STEP 4.0
#define INFU_DENSITY       1.0
#define INFU_EMPTY_ML      10.0
#define INFU_LOW_PCT       10.0

typedef enum { PH_IDLE = 0, PH_SETTLING, PH_CALIB, PH_MONITOR } infu_phase_t;
typedef enum { FSM_MONITOR = 0, FSM_SUSPECT, FSM_ALARM, FSM_RECOVER } infu_fsm_t;
typedef enum { LAB_NONE = -1, LAB_NORMAL = 0, LAB_FREE_FLOW = 1, LAB_OCCLUSION = 2 } infu_label_t;

/* 이벤트 비트 — 한 주기에 여러 개가 동시에 생길 수 있다 */
enum {
    EV_BAG_HUNG        = 1u << 0,
    EV_BAG_REMOVED     = 1u << 1,
    EV_BAG_CHANGED     = 1u << 2,
    EV_MONITOR_START   = 1u << 3,
    EV_CALIB_RETRY     = 1u << 4,
    EV_ALARM_FREE_FLOW = 1u << 5,
    EV_ALARM_OCCLUSION = 1u << 6,
    EV_RECOVERED       = 1u << 7,
    EV_LOW             = 1u << 8,
    EV_EMPTY           = 1u << 9,
    EV_HELD            = 1u << 10,   /* 이상치(손 닿음 등)로 이번 샘플을 버림 */
};

/* CNN 가중치 (float). 온도 보정된 softmax 를 쓴다. */
typedef struct {
    const float *Kc;   /* [3][3][1][8] */
    const float *bc;   /* [8] */
    const float *W1;   /* [32][16] */
    const float *b1;   /* [16] */
    const float *W2;   /* [16][3] */
    const float *b2;   /* [3] */
    float temperature;
} infu_weights_t;

typedef struct {
    /* 설정 */
    const infu_weights_t *W;
    double tare_g, bag_ml, rx_mlh, drop_g;   /* rx_mlh <= 0: 처방 없음 → 자가측정 */
    int   k_fixed, k_confirm; double p_min; bool gate;   /* k_fixed=0: K + m 자동 */
    /* 상태 */
    uint32_t t;
    infu_phase_t phase;
    bool  has_w;
    double w, p, w_prev;
    double hist[INFU_HIST_LEN]; int hist_n;
    int   m;
    int   warm, k_phase;   /* 백을 건 뒤 유효 샘플 수(최대 T_WARM_RX), 현재 자가측정 길이 */
    double w0, vn, vn0;
    int8_t ring[INFU_WINDOW]; int n_states;
    infu_fsm_t fsm; infu_label_t label_run; int run;
    double flow;
    int   big;
    bool  low_sent, empty_sent;
} infu_channel_t;

/* 한 주기 결과 — MQTT telemetry/event 로 그대로 보낸다 */
typedef struct {
    uint32_t t;
    infu_phase_t phase;
    double w, v;
    int8_t s;
    bool  has_probs;
    float  probs[3];   /* CNN 은 float32 */
    infu_label_t label;
    infu_fsm_t fsm;
    int   run;
    double flow_mlh, remaining_ml, eta_s;
    uint32_t events;
} infu_output_t;

void infu_channel_init(infu_channel_t *c, const infu_weights_t *W, double tare_g, double bag_ml,
                       double rx_mlh, int drip_set);
void infu_channel_set_prescription(infu_channel_t *c, double rx_mlh, double bag_ml, double tare_g, int drip_set);
void infu_channel_ack(infu_channel_t *c);
void infu_channel_step(infu_channel_t *c, double z, infu_output_t *out);
double infu_remaining_ml(const infu_channel_t *c);

/* CNN: S[16] (행 우선 4×4, -1/0/+1) → probs[3] */
void infu_cnn_forward(const infu_weights_t *W, const int8_t S[16], float probs[3]);

const char *infu_phase_name(infu_phase_t p);
const char *infu_fsm_name(infu_fsm_t f);
const char *infu_label_name(infu_label_t l);

#ifdef __cplusplus
}
#endif
#endif
