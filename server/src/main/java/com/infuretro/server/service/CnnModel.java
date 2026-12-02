package com.infuretro.server.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.infuretro.server.config.AppProperties;
import java.io.InputStream;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Component;

/**
 * 장치와 같은 4×4 패턴 CNN (ml/artifacts/model.json). 장치 이벤트에 실린 16칸 패턴을
 * 서버에서 다시 판정해 '서버 재검증' 결과로 남기고, 장치 판정과 다르면 메시지에 표시한다.
 * 계산 순서는 firmware/lib/infu_core/infu_cnn 과 같다 (float32).
 */
@Component
public class CnnModel {
    public static final String[] CLASSES = {"NORMAL", "FREE_FLOW", "OCCLUSION"};
    private final float[] Kc, bc, W1, b1, W2, b2;
    private final float temperature;
    private final String trainedAt;
    private final double testAcc;

    public CnnModel(AppProperties props, ResourceLoader loader, ObjectMapper om) throws Exception {
        try (InputStream in = loader.getResource(props.modelPath()).getInputStream()) {
            JsonNode m = om.readTree(in);
            JsonNode f = m.get("float");
            Kc = flat(f.get("Kc")); bc = flat(f.get("bc")); W1 = flat(f.get("W1")); b1 = flat(f.get("b1"));
            W2 = flat(f.get("W2")); b2 = flat(f.get("b2"));
            temperature = (float) m.get("temperature").asDouble();
            trainedAt = m.path("trained_at").asText();
            testAcc = m.path("metrics").path("test_acc").asDouble();
        }
        if (Kc.length != 72 || W1.length != 512 || W2.length != 48) throw new IllegalStateException("모델 모양이 다릅니다");
    }

    private static float[] flat(JsonNode n) {
        java.util.ArrayList<Float> out = new java.util.ArrayList<>();
        walk(n, out);
        float[] a = new float[out.size()];
        for (int i = 0; i < a.length; i++) a[i] = out.get(i);
        return a;
    }

    private static void walk(JsonNode n, java.util.List<Float> out) {
        if (n.isArray()) n.forEach(c -> walk(c, out)); else out.add((float) n.asDouble());
    }

    /** S: 16칸 (−1/0/+1, 행 우선) → [정상, 급속, 폐색] 확률 */
    public float[] forward(int[] S) {
        float[][][] A = new float[4][4][8];
        for (int r = 0; r < 4; r++)
            for (int c = 0; c < 4; c++)
                for (int f = 0; f < 8; f++) {
                    float v = bc[f];
                    for (int a = 0; a < 3; a++)
                        for (int b = 0; b < 3; b++) {
                            int rr = r + a - 1, cc = c + b - 1;
                            if (rr >= 0 && rr < 4 && cc >= 0 && cc < 4) v += (float) S[rr * 4 + cc] * Kc[(a * 3 + b) * 8 + f];
                        }
                    A[r][c][f] = Math.max(v, 0f);
                }
        float[] feat = new float[32]; int i = 0;
        for (int I = 0; I < 2; I++)
            for (int J = 0; J < 2; J++)
                for (int ch = 0; ch < 8; ch++)
                    feat[i++] = Math.max(Math.max(A[2 * I][2 * J][ch], A[2 * I][2 * J + 1][ch]),
                                         Math.max(A[2 * I + 1][2 * J][ch], A[2 * I + 1][2 * J + 1][ch]));
        float[] h = new float[16];
        for (int j = 0; j < 16; j++) {
            float v = b1[j];
            for (int k = 0; k < 32; k++) v += feat[k] * W1[k * 16 + j];
            h[j] = Math.max(v, 0f);
        }
        float[] z = new float[3]; float zmax = -Float.MAX_VALUE;
        for (int j = 0; j < 3; j++) {
            float v = b2[j];
            for (int k = 0; k < 16; k++) v += h[k] * W2[k * 3 + j];
            z[j] = v / temperature; zmax = Math.max(zmax, z[j]);
        }
        float sum = 0; float[] p = new float[3];
        for (int j = 0; j < 3; j++) { p[j] = (float) Math.exp(z[j] - zmax); sum += p[j]; }
        for (int j = 0; j < 3; j++) p[j] /= sum;
        return p;
    }

    public static String argmax(float[] p) {
        int k = 0;
        for (int i = 1; i < p.length; i++) if (p[i] > p[k]) k = i;
        return CLASSES[k];
    }

    public String trainedAt() { return trainedAt; }
    public double testAcc() { return testAcc; }
}
