-- 폴대별 장치 키: 원문은 발급할 때 한 번만 보여 주고, DB에는 SHA-256 해시만 둔다
ALTER TABLE pole ADD COLUMN device_key_hash VARCHAR(64);
ALTER TABLE pole ADD COLUMN key_issued_at TIMESTAMPTZ;
