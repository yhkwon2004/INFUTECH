package com.infuretro.server.config;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/**
 * Vercel ↔ Supabase 연동이 넣어 주는 POSTGRES_URL_NON_POOLING (postgres://user:pw@host:5432/db?sslmode=require)을
 * JDBC 설정으로 바꾼다. DB_URL을 직접 주면 그것이 우선한다. 비밀번호는 코드 · 저장소에 남지 않는다.
 */
public class DatabaseUrlEnvironment implements EnvironmentPostProcessor {
    @Override
    public void postProcessEnvironment(ConfigurableEnvironment env, SpringApplication app) {
        if (env.getProperty("DB_URL") != null) return;
        String raw = env.getProperty("POSTGRES_URL_NON_POOLING");
        if (raw == null || raw.isBlank()) raw = env.getProperty("DATABASE_URL");
        if (raw == null || raw.isBlank()) return;
        URI u = URI.create(raw.replaceFirst("^postgres(ql)?://", "http://"));
        String[] cred = u.getRawUserInfo() == null ? new String[]{"", ""} : u.getRawUserInfo().split(":", 2);
        Map<String, Object> m = new HashMap<>();
        int port = u.getPort() < 0 ? 5432 : u.getPort();
        String ssl = "require";                                   // 기본은 TLS 필수, URL에 sslmode 가 있으면 그 값
        if (u.getQuery() != null) for (String kv : u.getQuery().split("&")) if (kv.startsWith("sslmode=")) ssl = kv.substring(8);
        m.put("spring.datasource.url", "jdbc:postgresql://" + u.getHost() + ":" + port + u.getPath() + "?sslmode=" + ssl);
        m.put("spring.datasource.username", URLDecoder.decode(cred[0], StandardCharsets.UTF_8));
        m.put("spring.datasource.password", cred.length > 1 ? URLDecoder.decode(cred[1], StandardCharsets.UTF_8) : "");
        env.getPropertySources().addFirst(new MapPropertySource("vercelPostgres", m));
    }
}
