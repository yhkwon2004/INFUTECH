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
#define INFU_LOW_ML        50.0     /* 잔량이 이 이하 → LOW (작은 백은 용량의 LOW_FRAC 이하) */
#define INFU_LOW_FRAC      0.25
#define INFU_REV_G         5.0      /* 무게 역증가: 최근 REV_WIN초 최저보다 이만큼 무거운 상태가 */
#define INFU_REV_WIN       60       /*   REV_HOLD초 이어지면 역류 · 외력 */
#define INFU_REV_HOLD      5

/* 폴대 단위 판단 (core.py PoleGuard 와 동일) */
#define INFU_N_CH          4
#define INFU_SHOCK_G       15.0
#define INFU_TILT_G        8.0
#define INFU_FALL_WIN      3
#define INFU_FALL_CLEAR    3
#define INFU_IDLE_STABLE   10
#define INFU_BASE_ALPHA    (1.0 / 60.0)
#define INFU_IMPACT_COOLDOWN 30

typedef enum { PH_IDLE = 0, PH_SETTLING, PH_CALIB, PH_MONITOR } infu_phase_t;
typedef enum { FSM_MONITOR = 0, FSM_SUSPECT, FSM_ALARM, FSM_RECOVER } infu_fsm_t;
typedef enum { LAB_NONE = -1, LAB_NORMAL = 0, LAB_FREE_FLOW = 1, LAB_OCCLUSION = 2 } infu_label_t;
/* ALARM 상태의 원인. 급속 · 폐색은 CNN(트랙 1), 역류 · 외력은 무게 규칙(트랙 2) */
typedef enum { ALM_NONE = -1, ALM_FREE_FLOW = 0, ALM_OCCLUSION = 1, ALM_BACKFLOW = 2 } infu_alarm_t;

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
    EV_ALARM_BACKFLOW  = 1u << 11,   /* 무게 역증가 — 역류 · 외력 */
};
#define INFU_EV_COUNT 12

/* 폴대 단위 이벤트 */
enum {
    EVP_IMPACT  = 1u << 0,           /* 두 채널 이상 동시 충격 */
    EVP_FALL    = 1u << 1,           /* 폴대 전도 */
    EVP_UPRIGHT = 1u << 2,           /* 전도 해제 */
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
    infu_alarm_t alarm; int rev_run, rev_mute;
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
    infu_alarm_t alarm;
    int   run;
    double flow_mlh, remaining_ml, eta_s;
    uint32_t events;
} infu_output_t;

/* 폴대 한 대(갈고리 4개)의 충격 · 전도 판단 상태 */
typedef struct {
    int32_t t;
    bool   loaded[INFU_N_CH];
    int32_t lost_t[INFU_N_CH];
    double base[INFU_N_CH];
    int32_t shock_t, impact_t;
    bool   fallen; int up_run;
} infu_pole_t;

void infu_channel_init(infu_channel_t *c, const infu_weights_t *W, double tare_g, double bag_ml,
                       double rx_mlh, int drip_set);
void infu_channel_set_prescription(infu_channel_t *c, double rx_mlh, double bag_ml, double tare_g, int drip_set);
void infu_channel_ack(infu_channel_t *c);
void infu_channel_step(infu_channel_t *c, double z, infu_output_t *out);
double infu_remaining_ml(const infu_channel_t *c);

/* 폴대 단위: 채널 처리보다 먼저 1초마다 부른다. z: 채널별 무게 [g], spread: 1초 내 흔들림 폭 [g] → EVP_* */
void infu_pole_init(infu_pole_t *p);
uint32_t infu_pole_step(infu_pole_t *p, const double z[INFU_N_CH], const double spread[INFU_N_CH]);
void infu_pole_ack(infu_pole_t *p);

/* CNN: S[16] (행 우선 4×4, -1/0/+1) → probs[3] */
void infu_cnn_forward(const infu_weights_t *W, const int8_t S[16], float probs[3]);

const char *infu_phase_name(infu_phase_t p);
const char *infu_fsm_name(infu_fsm_t f);
const char *infu_label_name(infu_label_t l);
const char *infu_alarm_name(infu_alarm_t a);

#ifdef __cplusplus
}
#endif
#endif
