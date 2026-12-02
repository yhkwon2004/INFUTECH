-- 소셜 로그인 연결: 구글 계정 1개 ↔ 간호사 또는 환자 1명
CREATE TABLE social_account (
    id          BIGSERIAL PRIMARY KEY,
    provider    VARCHAR(16)  NOT NULL,            -- GOOGLE
    subject     VARCHAR(128) NOT NULL,            -- 구글 사용자 고유 ID (sub)
    email       VARCHAR(255),
    nurse_id    BIGINT REFERENCES nurse(id) ON DELETE CASCADE,
    patient_id  BIGINT REFERENCES patient(id) ON DELETE CASCADE,
    linked_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login_at TIMESTAMPTZ,
    UNIQUE (provider, subject),
    CHECK ((nurse_id IS NULL) <> (patient_id IS NULL))
);
CREATE UNIQUE INDEX social_account_nurse ON social_account (provider, nurse_id) WHERE nurse_id IS NOT NULL;
CREATE UNIQUE INDEX social_account_patient ON social_account (provider, patient_id) WHERE patient_id IS NOT NULL;
