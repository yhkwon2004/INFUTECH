/*
 * PC에서 C 코어를 Python 기준 구현(ml/infu/core.py)과 비교한다.
 *   make -C firmware/test/host
 * 단계 · FSM · 부호 · 라벨 · 이벤트는 정확히 같아야 하고,
 * 무게 · 유속 · 잔량은 1e-9 상대오차, CNN 확률은 2e-5 안에서 같아야 한다.
 */
#include <math.h>
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "infu_core.h"
#include "infu_weights.h"

static int close_rel(double a, double b, double tol) {
    return fabs(a - b) <= tol * (1.0 + fabs(b));
}

int main(int argc, char **argv) {
    const char *path = argc > 1 ? argv[1] : "golden.txt";
    FILE *f = strcmp(path, "-") == 0 ? stdin : fopen(path, "r");
    if (!f) { perror(path); return 2; }
    char name[64];
    double tare, bag, rx; int drip, n;
    int cases = 0, steps = 0, fails = 0;
    for (;;) {
        int c;
        do { c = fgetc(f); } while (isspace(c));
        if (c == EOF) break;
        if (c != 'C' || fscanf(f, "ASE %63s %lf %lf %lf %d %d", name, &tare, &bag, &rx, &drip, &n) != 6 || n <= 0) {
            fprintf(stderr, "invalid case header after case %d\n", cases); return 2;
        }
        infu_channel_t ch;
        infu_channel_init(&ch, &INFU_WEIGHTS, tare, bag, rx, drip);
        int case_fail = 0;
        for (int i = 0; i < n; i++) {
            char cmd[8];
            while (fscanf(f, " %7[A-Z]", cmd) == 1) {
                if (!strcmp(cmd, "RX") && fscanf(f, "%lf %d", &rx, &drip) == 2)
                    infu_channel_set_prescription(&ch, rx, bag, tare, drip);
                else if (!strcmp(cmd, "ACK")) infu_channel_ack(&ch);
                else { fprintf(stderr, "bad command in %s line %d\n", name, i); return 2; }
            }
            double z, w, flow, rem; int ph, fsm, s, lab, run; unsigned mask; float p0, p1, p2;
            if (fscanf(f, "%lf %d %d %d %d %d %u %lf %lf %lf %f %f %f", &z, &ph, &fsm, &s, &lab, &run, &mask, &w, &flow,
                       &rem, &p0, &p1, &p2) != 13) { fprintf(stderr, "parse error in %s line %d\n", name, i); return 2; }
            infu_output_t o;
            infu_channel_step(&ch, z, &o);
            steps++;
            /* 기준 벡터에 기록된 잔량과 유속으로 종료 예상도 대조한다. */
            double eta = flow > 1e-4 * 3600.0 / INFU_DENSITY ? rem * 3600.0 / flow : -1.0;
            int bad = !close_rel(o.eta_s, eta, 1e-9) || o.has_probs != (lab >= 0) ||
                      (int)o.phase != ph || (int)o.fsm != fsm || o.s != s || (int)o.label != lab || o.run != run ||
                      o.events != mask || !close_rel(o.w, w, 1e-9) || !close_rel(o.flow_mlh, flow, 1e-9) ||
                      !close_rel(o.remaining_ml, rem, 1e-9);
            if (o.has_probs)
                bad |= !(fabsf(o.probs[0] - p0) <= 2e-5f && fabsf(o.probs[1] - p1) <= 2e-5f && fabsf(o.probs[2] - p2) <= 2e-5f);
            if (bad && case_fail < 3) {
                fprintf(stderr, "[%s t=%d] ph %d/%d fsm %d/%d s %d/%d lab %d/%d run %d/%d ev %u/%u w %.6f/%.6f flow %.4f/%.4f p %.5f,%.5f,%.5f / %.5f,%.5f,%.5f\n",
                        name, i, o.phase, ph, o.fsm, fsm, o.s, s, o.label, lab, o.run, run, o.events, mask, o.w, w,
                        o.flow_mlh, flow, o.probs[0], o.probs[1], o.probs[2], p0, p1, p2);
            }
            case_fail += bad;
        }
        printf("%-22s %4d steps  %s\n", name, n, case_fail ? "FAIL" : "ok");
        fails += case_fail; cases++;
    }
    if (ferror(f)) return 2;
    fclose(f);
    printf("%d cases, %d steps, %d mismatching steps\n", cases, steps, fails);
    return fails || !steps ? 1 : 0;
}
