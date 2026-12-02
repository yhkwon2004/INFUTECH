package com.infuretro.server.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "infu")
public record AppProperties(Jwt jwt, List<String> corsOrigins, Mqtt mqtt, String modelPath, Alerts alerts, Push push,
                            boolean seedDemo) {
    public record Jwt(String secret, int ttlHours) {}
    public record Mqtt(String url, String username, String password, String clientId, String topicPrefix,
                       boolean embeddedBroker, int embeddedPort) {}
    public record Alerts(int escalateAfterSec, int renotifyEverySec, int offlineAfterSec, int changeSoonMin,
                         int rateDeviationPct, int rateDeviationSec, int batteryLowPct) {}
    public record Push(String fcmCredentials) {}
}
