package com.infuretro.server.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "infu")
public record AppProperties(Jwt jwt, List<String> corsOrigins, Mqtt mqtt, String modelPath, Alerts alerts, Push push,
                            boolean seedDemo, Google google, Device device, String adminPassword, int seedPatients) {
    public record Jwt(String secret, int ttlHours) {}
    public record Mqtt(boolean enabled, String url, String username, String password, String clientId, String topicPrefix,
                       boolean embeddedBroker, int embeddedPort) {}
    public record Alerts(int escalateAfterSec, int renotifyEverySec, int offlineAfterSec, int changeSoonMin,
                         int rateDeviationPct, int rateDeviationSec, int batteryLowPct) {}
    public record Push(String fcmCredentials) {}
    /** HTTPS 장치 수신. enabled=false 이면 닫혀 있다(503). key = 장치 공용 키(X-Device-Key). */
    public record Device(boolean ingestEnabled, String key, int telemetrySec) {}
    /** 구글 로그인: OAuth 클라이언트 ID (비우면 구글 로그인 끔). jwkSetUri 는 테스트에서만 바꾼다. */
    public record Google(String clientId, String jwkSetUri) {}
}
