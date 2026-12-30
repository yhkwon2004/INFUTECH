/*
 * PC에서 C 코어를 Python 기준 구현(ml/infu/core.py)과 비교한다.
 *   make -C firmware/test/host
 * 단계 · FSM · 부호 · 라벨 · 이벤트 · 경보 원인 · 폴대 전도 판단은 정확히 같아야 하고,
 * 무게 · 유속 · 잔량은 1e-9 상대오차, CNN 확률은 2e-5 안에서 같아야 한다.
 */
#include <math.h>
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
    FILE *f = fopen(path, "r");
    if (!f) { perror(path); return 2; }
    char kind[8], name[64];
    double tare, bag, rx; int drip, n;
    int cases = 0, steps = 0, fails = 0;
    while (fscanf(f, " %7s %63s", kind, name) == 2) {
        if (!strcmp(kind, "POLE")) {                       /* 폴대 단위: 충격 · 전도 */
            if (fscanf(f, "%d", &n) != 1) { fprintf(stderr, "parse error in %s\n", name); return 2; }
            infu_pole_t pole; infu_pole_init(&pole);
            int case_fail = 0;
            for (int i = 0; i < n; i++) {
                double z[4], sp[4]; unsigned mask; int fallen;
                if (fscanf(f, "%lf %lf %lf %lf %lf %lf %lf %lf %u %d", &z[0], &z[1], &z[2], &z[3], &sp[0], &sp[1], &sp[2],
                           &sp[3], &mask, &fallen) != 10) { fprintf(stderr, "parse error in %s line %d\n", name, i); return 2; }
                uint32_t ev = infu_pole_step(&pole, z, sp);
                steps++;
                int bad = ev != mask || (int)pole.fallen != fallen;
                if (bad && case_fail < 3) fprintf(stderr, "[%s t=%d] ev %u/%u fallen %d/%d\n", name, i, ev, mask, pole.fallen, fallen);
                case_fail += bad;
            }
            printf("%-22s %4d steps  %s\n", name, n, case_fail ? "FAIL" : "ok");
            fails += case_fail; cases++;
            continue;
        }
        if (strcmp(kind, "CASE") || fscanf(f, "%lf %lf %lf %d %d", &tare, &bag, &rx, &drip, &n) != 5) {
            fprintf(stderr, "parse error near %s %s\n", kind, name); return 2;
        }
        infu_channel_t ch;
        infu_channel_init(&ch, &INFU_WEIGHTS, tare, bag, rx, drip);
        int case_fail = 0;
        for (int i = 0; i < n; i++) {
            double z, w, flow, rem; int ph, fsm, s, lab, run, alm; unsigned mask; float p0, p1, p2;
            if (fscanf(f, "%lf %d %d %d %d %d %u %lf %lf %lf %f %f %f %d", &z, &ph, &fsm, &s, &lab, &run, &mask, &w, &flow,
                       &rem, &p0, &p1, &p2, &alm) != 14) { fprintf(stderr, "parse error in %s line %d\n", name, i); return 2; }
            infu_output_t o;
            infu_channel_step(&ch, z, &o);
            steps++;
            int bad = (int)o.phase != ph || (int)o.fsm != fsm || o.s != s || (int)o.label != lab || o.run != run ||
                      o.events != mask || (int)o.alarm != alm || !close_rel(o.w, w, 1e-9) || !close_rel(o.flow_mlh, flow, 1e-9) ||
                      !close_rel(o.remaining_ml, rem, 1e-9);
            if (o.has_probs)
                bad |= fabsf(o.probs[0] - p0) > 2e-5f || fabsf(o.probs[1] - p1) > 2e-5f || fabsf(o.probs[2] - p2) > 2e-5f;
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
    fclose(f);
    printf("%d cases, %d steps, %d mismatching steps\n", cases, steps, fails);
    return fails ? 1 : 0;
}
