-- INFU RETRO 서비스 스키마 v1 (PostgreSQL)

CREATE TABLE ward (
    id          VARCHAR(16) PRIMARY KEY,           -- 예: 3A
    name        VARCHAR(64) NOT NULL
);

CREATE TABLE room (
    id          BIGSERIAL PRIMARY KEY,
    ward_id     VARCHAR(16) NOT NULL REFERENCES ward(id),
    name        VARCHAR(32) NOT NULL,              -- 예: 301A
    UNIQUE (ward_id, name)
);

CREATE TABLE bed (
    id          BIGSERIAL PRIMARY KEY,
    room_id     BIGINT NOT NULL REFERENCES room(id),
    label       VARCHAR(32) NOT NULL,              -- 예: 301A-1
    position    INT NOT NULL DEFAULT 0,
    UNIQUE (room_id, label)
);

CREATE TABLE nurse (
    id            BIGSERIAL PRIMARY KEY,
    employee_no   VARCHAR(32) NOT NULL UNIQUE,
    name          VARCHAR(64) NOT NULL,
    role          VARCHAR(16) NOT NULL,            -- HEAD / NURSE
    ward_id       VARCHAR(16) REFERENCES ward(id),
    password_hash VARCHAR(100) NOT NULL,
    on_duty       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE patient (
    id                BIGSERIAL PRIMARY KEY,
    name              VARCHAR(64) NOT NULL,
    birth_date        DATE,
    sex               VARCHAR(8),
    phone             VARCHAR(20) UNIQUE,
    pin_hash          VARCHAR(100),
    bed_id            BIGINT UNIQUE REFERENCES bed(id),
    nurse_id          BIGINT REFERENCES nurse(id),
    note              VARCHAR(500),
    admitted_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    discharged_at     TIMESTAMPTZ
);

CREATE TABLE pole (
    id            VARCHAR(32) PRIMARY KEY,         -- 예: IVP-3A-01 (장치가 MAC으로 만든 ID)
    ward_id       VARCHAR(16) REFERENCES ward(id),
    bed_id        BIGINT UNIQUE REFERENCES bed(id),
    fw            VARCHAR(32),
    online        BOOLEAN NOT NULL DEFAULT FALSE,
    last_seen_at  TIMESTAMPTZ,
    battery_pct   INT,
    battery_mv    INT,
    charging      BOOLEAN,
    usb_power     BOOLEAN,
    rssi          INT,
    boot_id       VARCHAR(32)
);

CREATE TABLE infusion (
    id              BIGSERIAL PRIMARY KEY,
    patient_id      BIGINT NOT NULL REFERENCES patient(id),
    pole_id         VARCHAR(32) REFERENCES pole(id),
    channel         INT NOT NULL CHECK (channel BETWEEN 1 AND 4),
    drug_name       VARCHAR(100) NOT NULL,
    volume_ml       NUMERIC(7,1) NOT NULL,
    rx_rate_mlh     NUMERIC(7,1),                  -- 처방 유속 mL/h (없으면 장치 자가측정)
    drip_set        INT NOT NULL DEFAULT 20,       -- gtt/mL
    tare_g          NUMERIC(6,1) NOT NULL DEFAULT 30,
    status          VARCHAR(16) NOT NULL,          -- PRESCRIBED / RUNNING / PAUSED / COMPLETED / STOPPED
    prescribed_by   VARCHAR(64),
    prescribed_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    started_at      TIMESTAMPTZ,
    ended_at        TIMESTAMPTZ,
    -- 장치 최신값
    phase           VARCHAR(16),
    fsm             VARCHAR(16),
    label           VARCHAR(16),
    p_normal        REAL, p_free_flow REAL, p_occlusion REAL,
    weight_g        NUMERIC(8,2),
    flow_mlh        NUMERIC(7,1),
    remaining_ml    NUMERIC(7,1),
    eta_at          TIMESTAMPTZ,
    updated_at      TIMESTAMPTZ
);
CREATE INDEX infusion_active ON infusion (pole_id, channel) WHERE status IN ('PRESCRIBED','RUNNING','PAUSED');
CREATE INDEX infusion_patient ON infusion (patient_id);

CREATE TABLE telemetry_sample (
    infusion_id   BIGINT NOT NULL REFERENCES infusion(id) ON DELETE CASCADE,
    ts            TIMESTAMPTZ NOT NULL,
    weight_g      REAL,
    flow_mlh      REAL,
    remaining_ml  REAL,
    label         VARCHAR(16),
    p_free_flow   REAL,
    p_occlusion   REAL,
    PRIMARY KEY (infusion_id, ts)
);

CREATE TABLE alert (
    id              BIGSERIAL PRIMARY KEY,
    ward_id         VARCHAR(16),
    patient_id      BIGINT REFERENCES patient(id),
    infusion_id     BIGINT REFERENCES infusion(id),
    pole_id         VARCHAR(32),
    channel         INT,
    type            VARCHAR(24) NOT NULL,
    severity        VARCHAR(12) NOT NULL,          -- EMERGENCY / WARNING / INFO
    status          VARCHAR(12) NOT NULL,          -- OPEN / ACKED / RESOLVED
    message         VARCHAR(300) NOT NULL,
    device_event_id VARCHAR(64),
    p_free_flow     REAL, p_occlusion REAL,
    server_label    VARCHAR(16),                   -- 서버 CNN 재검증 결과
    pattern         VARCHAR(64),                   -- 16칸 상태열 (예: "0,0,1,...")
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    occurrences     INT NOT NULL DEFAULT 1,
    assigned_nurse_id BIGINT REFERENCES nurse(id),
    escalation_level  INT NOT NULL DEFAULT 0,
    next_notify_at    TIMESTAMPTZ,
    snoozed_until     TIMESTAMPTZ,
    acked_by        BIGINT REFERENCES nurse(id),
    acked_at        TIMESTAMPTZ,
    resolved_at     TIMESTAMPTZ
);
CREATE UNIQUE INDEX alert_device_event ON alert (device_event_id) WHERE device_event_id IS NOT NULL;
CREATE INDEX alert_open ON alert (ward_id, status);

CREATE TABLE infusion_record (
    id            BIGSERIAL PRIMARY KEY,
    infusion_id   BIGINT NOT NULL REFERENCES infusion(id) ON DELETE CASCADE,
    ts            TIMESTAMPTZ NOT NULL DEFAULT now(),
    kind          VARCHAR(24) NOT NULL,            -- PRESCRIBED / STARTED / PAUSED / RESUMED / RATE_CHANGED / BAG_CHANGED / ALERT / ACK / HOURLY / NOTE / COMPLETED / STOPPED
    detail        VARCHAR(500),
    nurse_id      BIGINT REFERENCES nurse(id)
);
CREATE INDEX infusion_record_inf ON infusion_record (infusion_id, ts);

CREATE TABLE device_token (
    token        VARCHAR(255) PRIMARY KEY,
    patient_id   BIGINT REFERENCES patient(id),
    nurse_id     BIGINT REFERENCES nurse(id),
    platform     VARCHAR(16),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
