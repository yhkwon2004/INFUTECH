/* INFU RETRO 채널 처리 코어 — ml/infu/core.py 의 Channel 과 같은 계산. */
#include "infu_core.h"

#include <math.h>
#include <string.h>

static void to_idle(infu_channel_t *c) {
    c->phase = PH_IDLE;
    c->has_w = false; c->w = 0; c->p = INFU_P_INIT; c->w_prev = 0;
    c->hist_n = 0; c->m = 1;
    c->warm = c->k_phase = 0; c->w0 = 0; c->vn = 0; c->vn0 = 0;
    memset(c->ring, 0, sizeof c->ring); c->n_states = 0;
    c->fsm = FSM_MONITOR; c->label_run = LAB_NONE; c->run = 0;
    c->alarm = ALM_NONE; c->rev_run = 0; c->rev_mute = 0;
    c->flow = 0; c->big = 0;
    c->low_sent = c->empty_sent = false;
}

void infu_channel_init(infu_channel_t *c, const infu_weights_t *W, double tare_g, double bag_ml,
                       double rx_mlh, int drip_set) {
    memset(c, 0, sizeof *c);
    c->W = W;
    c->tare_g = tare_g; c->bag_ml = bag_ml; c->rx_mlh = rx_mlh > 0 ? rx_mlh : 0;
    c->drop_g = INFU_DENSITY / (double)(drip_set > 0 ? drip_set : 20);
    c->k_fixed = 0; c->k_confirm = INFU_K_CONFIRM; c->p_min = INFU_P_MIN_VOTE; c->gate = true;
    c->t = 0;
    to_idle(c);
}

void infu_channel_ack(infu_channel_t *c) {
    if (c->fsm == FSM_ALARM || c->fsm == FSM_SUSPECT) {
        c->fsm = FSM_RECOVER; c->label_run = LAB_NONE; c->run = 0;
        c->alarm = ALM_NONE; c->rev_run = 0; c->rev_mute = INFU_REV_WIN;
    }
}

/* 최근 REV_WIN초의 최저 칼만 무게 대비 현재 무게 증가량 [g] */
static double rise(const infu_channel_t *c) {
    int L = INFU_REV_WIN < c->hist_n - 1 ? INFU_REV_WIN : c->hist_n - 1;
    double mn = c->hist[c->hist_n - 1 - L];
    for (int i = c->hist_n - L; i < c->hist_n; i++) if (c->hist[i] < mn) mn = c->hist[i];
    return c->w - mn;
}

double infu_remaining_ml(const infu_channel_t *c) {
    if (!c->has_w) return 0.0;
    double r = (c->w - c->tare_g) / INFU_DENSITY;
    return r > 0 ? r : 0.0;
}

static void restart_settling(infu_channel_t *c, double z) {
    to_idle(c);
    c->phase = PH_SETTLING; c->has_w = true; c->w = z; c->w_prev = z; c->p = INFU_P_INIT;
}

static void set_window(infu_channel_t *c) {
    double m = ceil(INFU_DROPS_PER_STEP * c->drop_g / c->vn);
    if (m < 1) m = 1;
    if (m > INFU_M_MAX) m = INFU_M_MAX;
    c->m = (int)m;
    c->k_confirm = c->k_fixed > 0 ? c->k_fixed : INFU_K_CONFIRM + c->m;
}

static void start_monitor(infu_channel_t *c, double vn) {
    c->vn = vn; c->vn0 = vn; c->phase = PH_MONITOR;
    set_window(c);
}

void infu_channel_set_prescription(infu_channel_t *c, double rx_mlh, double bag_ml, double tare_g, int drip_set) {
    double prev_rx = c->rx_mlh, prev_drop = c->drop_g;
    c->rx_mlh = rx_mlh > 0 ? rx_mlh : 0;
    if (bag_ml > 0) c->bag_ml = bag_ml;
    if (tare_g >= 0) c->tare_g = tare_g;
    if (drip_set > 0) c->drop_g = INFU_DENSITY / (double)drip_set;
    if (prev_rx == c->rx_mlh && prev_drop == c->drop_g) return;

    if (c->phase == PH_CALIB && c->rx_mlh > 0) c->phase = PH_SETTLING;
    if (c->phase == PH_SETTLING) c->hist_n = 0;
    if (c->phase != PH_MONITOR) return;

    /* 이전 기준의 차분과 투표를 지우되 ALARM/RECOVER와 잔량 경보는 유지한다. */
    c->hist_n = 0; c->flow = 0;
    memset(c->ring, 0, sizeof c->ring); c->n_states = 0;
    c->label_run = LAB_NONE; c->run = 0;
    if (c->fsm == FSM_SUSPECT) c->fsm = FSM_MONITOR;
    if (c->rx_mlh > 0) {
        start_monitor(c, c->rx_mlh * INFU_DENSITY / 3600.0);
    } else if (prev_rx > 0) {
        c->phase = PH_SETTLING;  /* 다음 유효 샘플부터 자가측정 */
        c->vn = c->vn0 = 0;
    } else {
        set_window(c);
    }
}

/* 물리 확인: 확인 구간 전체의 평균 유속이 실제로 허용 범위 밖인가 (짧은 방울 몰림은 평균이 돌아온다) */
static bool physically_confirmed(const infu_channel_t *c, infu_label_t label) {
    int L = c->k_confirm + c->m;
    int Ld = (int)ceil(INFU_GATE_DROPS * c->drop_g / c->vn);
    if (Ld > L) L = Ld;
    if (L > INFU_HIST_LEN - 1) L = INFU_HIST_LEN - 1;
    if (L > c->hist_n - 1) L = c->hist_n - 1;
    double v_long = (c->hist[c->hist_n - 1 - L] - c->w) / (double)L;
    return label == LAB_FREE_FLOW ? v_long > c->vn * (1 + INFU_TAU) : v_long < c->vn * (1 - INFU_TAU);
}

static uint32_t run_fsm(infu_channel_t *c, infu_label_t label, double pmax) {
    if (c->fsm == FSM_RECOVER) {
        if (label == LAB_NORMAL) { c->fsm = FSM_MONITOR; return EV_RECOVERED; }
        return 0;
    }
    if (c->fsm == FSM_ALARM) return 0;                  /* ACK 전까지 유지 */
    if (label == LAB_NORMAL) { c->fsm = FSM_MONITOR; c->label_run = LAB_NONE; c->run = 0; return 0; }
    if (pmax < c->p_min) return 0;                      /* 불확실 → 세지 않음 */
    c->run = (label == c->label_run) ? c->run + 1 : 1;
    c->label_run = label;
    if (c->run >= c->k_confirm && (!c->gate || physically_confirmed(c, label))) {
        c->fsm = FSM_ALARM;
        if (label == LAB_FREE_FLOW) { c->alarm = ALM_FREE_FLOW; return EV_ALARM_FREE_FLOW; }
        /* 느려진 것이 아니라 무게가 도로 늘고 있으면 폐색이 아니라 역류 · 외력 */
        if (rise(c) >= INFU_REV_G / 2) { c->alarm = ALM_BACKFLOW; return EV_ALARM_BACKFLOW; }
        c->alarm = ALM_OCCLUSION; return EV_ALARM_OCCLUSION;
    }
    c->fsm = FSM_SUSPECT;
    return 0;
}

static void fill_out(const infu_channel_t *c, infu_output_t *o, uint32_t ev, int8_t s, double v) {
    o->t = c->t; o->phase = c->phase; o->w = c->has_w ? c->w : 0.0; o->v = v; o->s = s;
    o->fsm = c->fsm; o->alarm = c->alarm; o->run = c->run; o->events = ev;
    o->flow_mlh = c->phase == PH_MONITOR ? c->flow * 3600.0 / INFU_DENSITY : 0.0;
    o->remaining_ml = infu_remaining_ml(c);
    o->eta_s = (c->phase == PH_MONITOR && c->flow > 1e-4) ? o->remaining_ml / (c->flow / INFU_DENSITY) : -1.0;
}

void infu_channel_step(infu_channel_t *c, double z, infu_output_t *o) {
    uint32_t ev = 0; int8_t s = 0; double v = 0.0;
    c->t++;
    o->has_probs = false; o->label = LAB_NONE;
    if (!isfinite(z)) {
        fill_out(c, o, EV_HELD, s, v); return;
    }
    if (z < INFU_MIN_BAG_G) {
        if (c->phase != PH_IDLE) { ev |= EV_BAG_REMOVED; to_idle(c); }
        fill_out(c, o, ev, s, v); return;
    }
    if (c->phase == PH_IDLE) {
        restart_settling(c, z); ev |= EV_BAG_HUNG;
        fill_out(c, o, ev, s, v); return;
    }
    /* 이상치 게이트 */
    double p_prior = c->p + INFU_Q_PROC;
    double innov = z - c->w;
    if (fabs(innov) > INFU_STEP_G) {
        c->big++;
        if (c->big >= INFU_STEP_HOLD) { restart_settling(c, z); ev |= EV_BAG_CHANGED; }
        else ev |= EV_HELD;
        fill_out(c, o, ev, s, v); return;
    }
    c->big = 0;
    c->w_prev = c->w;
    if (!c->hist_n && c->warm) {
        /* 처방 변경 전 칼만 지연분을 새 유속에 섞지 않는다. */
        c->w = z; c->p = INFU_P_INIT;
    } else {
        double k = p_prior / (p_prior + INFU_R_MEAS);
        c->w = c->w + k * innov;
        c->p = (1.0 - k) * p_prior;
    }
    if (c->warm < INFU_T_WARM_RX) c->warm++;
    if (c->hist_n < INFU_HIST_LEN) c->hist[c->hist_n++] = c->w;
    else { memmove(c->hist, c->hist + 1, sizeof(double) * (INFU_HIST_LEN - 1)); c->hist[INFU_HIST_LEN - 1] = c->w; }

    bool monitoring = c->phase == PH_MONITOR;
    if (c->phase == PH_SETTLING) {
        if (c->warm >= (c->rx_mlh > 0 ? INFU_T_WARM_RX : INFU_T_WARM)) {
            if (c->rx_mlh > 0) { start_monitor(c, c->rx_mlh * INFU_DENSITY / 3600.0); ev |= EV_MONITOR_START; }
            else { c->phase = PH_CALIB; c->w0 = c->w; c->k_phase = 0; }
        }
    } else if (c->phase == PH_CALIB) {
        c->k_phase++;
        bool enough = (c->w0 - c->w) >= INFU_CALIB_DROPS * c->drop_g;
        if ((c->k_phase >= INFU_T_SETTLE && enough) || c->k_phase >= INFU_T_SETTLE_MAX) {
            double vn = (c->w0 - c->w) / (double)c->k_phase;
            if (vn >= INFU_V_MIN && vn <= INFU_V_MAX) { start_monitor(c, vn); ev |= EV_MONITOR_START; }
            else { c->w0 = c->w; c->k_phase = 0; ev |= EV_CALIB_RETRY; }
        }
    } else if (monitoring && c->hist_n > 1) {
        int m = c->m < c->hist_n - 1 ? c->m : c->hist_n - 1;
        v = (c->hist[c->hist_n - 1 - m] - c->w) / (double)m;
        double r = (v - c->vn) / c->vn;
        s = r < -INFU_TAU ? -1 : (r > INFU_TAU ? 1 : 0);
        memmove(c->ring, c->ring + 1, INFU_WINDOW - 1); c->ring[INFU_WINDOW - 1] = s;
        if (c->n_states < INFU_WINDOW) c->n_states++;
        /* 처방 변경 뒤 유속 EMA와 종료 예상은 온전한 차분 창부터 갱신한다. */
        if (m == c->m)
            c->flow = c->flow == 0.0 ? v : c->flow + INFU_FLOW_ALPHA * (v - c->flow);
        if (c->rx_mlh <= 0 && c->fsm == FSM_MONITOR && s == 0) {
            double vn = c->vn + INFU_VN_ALPHA * (v - c->vn);
            double lo = c->vn0 * (1 - INFU_VN_BOUND), hi = c->vn0 * (1 + INFU_VN_BOUND);
            c->vn = vn < lo ? lo : (vn > hi ? hi : vn);
        }
        /* 트랙 2: 무게 역증가 (역류 · 외력) */
        if (c->rev_mute > 0) { c->rev_mute--; c->rev_run = 0; }
        else if (rise(c) >= INFU_REV_G) c->rev_run++;
        else c->rev_run = 0;
        /* 폐색으로 먼저 알린 뒤라도 무게가 도로 늘면 역류 · 외력으로 바꿔 알린다 */
        if (c->rev_run >= INFU_REV_HOLD && (c->fsm == FSM_MONITOR || c->fsm == FSM_SUSPECT || c->alarm == ALM_OCCLUSION)) {
            c->fsm = FSM_ALARM; c->label_run = LAB_NONE; c->run = 0;
            c->alarm = ALM_BACKFLOW; ev |= EV_ALARM_BACKFLOW;
        }
        if (c->n_states >= INFU_WINDOW && c->W) {
            infu_cnn_forward(c->W, c->ring, o->probs);
            int ki = 0;
            for (int i = 1; i < 3; i++) if (o->probs[i] > o->probs[ki]) ki = i;
            o->has_probs = true; o->label = (infu_label_t)ki;
            ev |= run_fsm(c, (infu_label_t)ki, o->probs[ki]);
        }
    }
    if (monitoring) {
        double rem = infu_remaining_ml(c);
        if (rem <= INFU_EMPTY_ML && !c->empty_sent) { c->empty_sent = true; ev |= EV_EMPTY; }
        else if (rem <= (INFU_LOW_ML < INFU_LOW_FRAC * c->bag_ml ? INFU_LOW_ML : INFU_LOW_FRAC * c->bag_ml) && !c->low_sent) {
            c->low_sent = true; ev |= EV_LOW;
        }
    }
    fill_out(c, o, ev, s, v);
}

/* ── 폴대 단위: 충격 · 전도 (core.py PoleGuard) ─────────────────────── */
void infu_pole_init(infu_pole_t *p) {
    memset(p, 0, sizeof *p);
    for (int i = 0; i < INFU_N_CH; i++) p->lost_t[i] = -1000000;
    p->shock_t = -1000000; p->impact_t = -1000000;
}

void infu_pole_ack(infu_pole_t *p) { p->fallen = false; p->up_run = 0; }

uint32_t infu_pole_step(infu_pole_t *p, const double z[INFU_N_CH], const double spread[INFU_N_CH]) {
    p->t++;
    int n_shock = 0, n_loaded = 0, n_tilt = 0, n_lost = 0;
    for (int i = 0; i < INFU_N_CH; i++) if (spread[i] >= INFU_SHOCK_G) n_shock++;
    if (n_shock >= 2) p->shock_t = p->t;
    for (int i = 0; i < INFU_N_CH; i++) {
        bool now = z[i] >= INFU_MIN_BAG_G;
        if (p->loaded[i] && !now) p->lost_t[i] = p->t;
        p->loaded[i] = now;
        if (now) n_loaded++;
        else if (p->t - p->lost_t[i] > INFU_IDLE_STABLE) {      /* 한동안 비어 있던 갈고리만 영점 비교 */
            if (fabs(z[i] - p->base[i]) >= INFU_TILT_G) n_tilt++;
            p->base[i] += INFU_BASE_ALPHA * (z[i] - p->base[i]);
        }
    }
    if (p->fallen) {
        p->up_run = n_loaded > 0 ? p->up_run + 1 : 0;
        if (p->up_run >= INFU_FALL_CLEAR) { p->fallen = false; p->up_run = 0; return EVP_UPRIGHT; }
        return 0;
    }
    for (int i = 0; i < INFU_N_CH; i++) if (p->t - p->lost_t[i] <= INFU_FALL_WIN) n_lost++;
    if (n_loaded == 0 && n_lost >= 1 && (n_lost >= 2 || p->t - p->shock_t <= INFU_FALL_WIN || n_tilt >= 1)) {
        p->fallen = true; p->up_run = 0; return EVP_FALL;
    }
    if (n_shock >= 2 && p->t - p->impact_t > INFU_IMPACT_COOLDOWN) { p->impact_t = p->t; return EVP_IMPACT; }
    return 0;
}

/* ── CNN ───────────────────────────────────────────────────────────── */
void infu_cnn_forward(const infu_weights_t *W, const int8_t S[16], float probs[3]) {
    float A[4][4][8];
    for (int r = 0; r < 4; r++)
        for (int c = 0; c < 4; c++)
            for (int f = 0; f < 8; f++) {
                float v = W->bc[f];
                for (int a = 0; a < 3; a++)
                    for (int b = 0; b < 3; b++) {
                        int rr = r + a - 1, cc = c + b - 1;
                        if (rr >= 0 && rr < 4 && cc >= 0 && cc < 4)
                            v += (float)S[rr * 4 + cc] * W->Kc[(a * 3 + b) * 8 + f];
                    }
                A[r][c][f] = v > 0 ? v : 0;
            }
    float feat[32]; int i = 0;
    for (int I = 0; I < 2; I++)
        for (int J = 0; J < 2; J++)
            for (int ch = 0; ch < 8; ch++) {
                float m = A[2 * I][2 * J][ch];
                if (A[2 * I][2 * J + 1][ch] > m) m = A[2 * I][2 * J + 1][ch];
                if (A[2 * I + 1][2 * J][ch] > m) m = A[2 * I + 1][2 * J][ch];
                if (A[2 * I + 1][2 * J + 1][ch] > m) m = A[2 * I + 1][2 * J + 1][ch];
                feat[i++] = m;
            }
    float h[16];
    for (int j = 0; j < 16; j++) {
        float v = W->b1[j];
        for (int k = 0; k < 32; k++) v += feat[k] * W->W1[k * 16 + j];
        h[j] = v > 0 ? v : 0;
    }
    float z[3], zmax = -1e30f;
    for (int j = 0; j < 3; j++) {
        float v = W->b2[j];
        for (int k = 0; k < 16; k++) v += h[k] * W->W2[k * 3 + j];
        z[j] = v / W->temperature;
        if (z[j] > zmax) zmax = z[j];
    }
    float sum = 0;
    for (int j = 0; j < 3; j++) { probs[j] = expf(z[j] - zmax); sum += probs[j]; }
    for (int j = 0; j < 3; j++) probs[j] /= sum;
}

const char *infu_phase_name(infu_phase_t p) {
    static const char *n[] = {"IDLE", "SETTLING", "CALIB", "MONITOR"};
    return n[p];
}
const char *infu_fsm_name(infu_fsm_t f) {
    static const char *n[] = {"MONITOR", "SUSPECT", "ALARM", "RECOVER"};
    return n[f];
}
const char *infu_label_name(infu_label_t l) {
    static const char *n[] = {"NORMAL", "FREE_FLOW", "OCCLUSION"};
    return l == LAB_NONE ? "" : n[l];
}
const char *infu_alarm_name(infu_alarm_t a) {
    static const char *n[] = {"FREE_FLOW", "OCCLUSION", "BACKFLOW"};
    return a == ALM_NONE ? "" : n[a];
}
