package com.infuretro.server.mqtt;

import com.infuretro.server.config.AppProperties;
import io.moquette.broker.Server;
import io.moquette.broker.config.IConfig;
import io.moquette.broker.config.MemoryConfig;
import java.util.Properties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * 시연 · 개발용 내장 MQTT 브로커(Moquette). infu.mqtt.embedded-broker=true 일 때만 켜진다.
 * 운영은 Mosquitto(broker/ 디렉터리, TLS · 계정)를 쓴다.
 * 주의: Moquette 0.17(최신)은 CONNACK 을 받기 전에 PUBLISH 를 보내는 클라이언트를 처리하지 못해
 * 세션 처리 스레드가 멈출 수 있다. 붙는 클라이언트는 연결 확인 뒤에 발행해야 한다 (펌웨어 · 서버 · 시뮬레이터는 그렇게 한다).
 */
public class EmbeddedBroker implements AutoCloseable {
    private static final Logger log = LoggerFactory.getLogger(EmbeddedBroker.class);
    private final Server server = new Server();

    public EmbeddedBroker(AppProperties.Mqtt cfg) throws Exception {
        new java.io.File(System.getProperty("java.io.tmpdir"), "infu-moquette").mkdirs();
        Properties p = new Properties();
        p.setProperty(IConfig.HOST_PROPERTY_NAME, "0.0.0.0");
        p.setProperty(IConfig.PORT_PROPERTY_NAME, String.valueOf(cfg.embeddedPort()));
        p.setProperty(IConfig.ALLOW_ANONYMOUS_PROPERTY_NAME, "true");
        p.setProperty(IConfig.PERSISTENCE_ENABLED_PROPERTY_NAME, "false");
        p.setProperty(IConfig.WEB_SOCKET_PORT_PROPERTY_NAME, "disabled");
        p.setProperty("data_path", System.getProperty("java.io.tmpdir") + "/infu-moquette");
        server.startServer(new MemoryConfig(p));
        log.info("내장 MQTT 브로커 시작: 포트 {}", cfg.embeddedPort());
    }

    @Override
    public void close() {
        server.stopServer();
    }
}
