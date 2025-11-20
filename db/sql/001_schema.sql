-- Extensión necesaria para gen_random_uuid (si no existe)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE reservation_status AS ENUM ('PENDING','CONFIRMED','CANCELLED','COMPLETED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id TEXT NOT NULL,
  driver_id TEXT NOT NULL,
  passenger_id TEXT NOT NULL,
  seats INT NOT NULL DEFAULT 1 CHECK (seats >= 1),
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  status reservation_status NOT NULL DEFAULT 'PENDING',
  pickup_at TIMESTAMP WITH TIME ZONE NULL,
  notes TEXT NULL,
  deleted_at TIMESTAMP WITH TIME ZONE NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_reservations_updated_at ON reservations;
CREATE TRIGGER trg_reservations_updated_at
BEFORE UPDATE ON reservations
FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
