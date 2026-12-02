-- 서버리스(Vercel) 운영용
-- 1) 장치 명령 대기열: MQTT 없이 HTTPS로 붙는 장치는 다음 전송 응답으로 명령을 받아 간다
CREATE TABLE device_command (
    id            BIGSERIAL PRIMARY KEY,
    pole_id       VARCHAR(32) NOT NULL,
    payload       TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    delivered_at  TIMESTAMPTZ
);
CREATE INDEX device_command_pending ON device_command (pole_id, id) WHERE delivered_at IS NULL;

-- 2) 서버 내부 비밀값 (JWT 서명 키 등). 서버가 처음 뜰 때 만들어 저장하고, 어느 인스턴스든 같은 값을 쓴다.
CREATE TABLE app_secret (
    name        VARCHAR(64) PRIMARY KEY,
    value       VARCHAR(256) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
