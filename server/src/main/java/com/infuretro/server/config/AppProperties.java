package com.infuretro.server.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "infu")
public record AppProperties(Jwt jwt, List<String> corsOrigins, Mqtt mqtt, String modelPath, Alerts alerts, Push push,
                            boolean seedDemo, Google google) {
    public record Jwt(String secret, int ttlHours) {}
    public record Mqtt(String url, String username, String password, String clientId, String topicPrefix,
                       boolean embeddedBroker, int embeddedPort) {}
    public record Alerts(int escalateAfterSec, int renotifyEverySec, int offlineAfterSec, int changeSoonMin,
                         int rateDeviationPct, int rateDeviationSec, int batteryLowPct) {}
    public record Push(String fcmCredentials) {}
    /** 구글 로그인: OAuth 클라이언트 ID (비우면 구글 로그인 끔). jwkSetUri 는 테스트에서만 바꾼다. */
    public record Google(String clientId, String jwkSetUri) {}
}
