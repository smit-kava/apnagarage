BEGIN;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS username VARCHAR(60);
CREATE UNIQUE INDEX IF NOT EXISTS ux_users_username ON app_users(garage_id, lower(username)) WHERE username IS NOT NULL;
CREATE TABLE IF NOT EXISTS mechanic_profiles (
  garage_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  specialization VARCHAR(150) NOT NULL DEFAULT '',
  PRIMARY KEY (garage_id,user_id),
  FOREIGN KEY (garage_id,user_id) REFERENCES app_users(garage_id,user_id)
);
CREATE TABLE IF NOT EXISTS workshop_machines (
  machine_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  name VARCHAR(150) NOT NULL,
  code VARCHAR(60) NOT NULL,
  condition VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (condition IN ('AVAILABLE','IN_USE','MAINTENANCE')),
  notes TEXT NOT NULL DEFAULT '',
  deleted_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (garage_id,machine_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_machine_code ON workshop_machines(garage_id,lower(code)) WHERE deleted_at IS NULL;
CREATE TABLE IF NOT EXISTS mechanic_jobs (
  job_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL,
  mechanic_id BIGINT NOT NULL,
  machine_id BIGINT,
  title VARCHAR(200) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ASSIGNED' CHECK (status IN ('ASSIGNED','WORKING','COMPLETED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  FOREIGN KEY (garage_id,mechanic_id) REFERENCES app_users(garage_id,user_id),
  FOREIGN KEY (garage_id,machine_id) REFERENCES workshop_machines(garage_id,machine_id)
);
CREATE INDEX IF NOT EXISTS ix_mechanic_jobs ON mechanic_jobs(garage_id,mechanic_id,created_at DESC);
COMMIT;
