CREATE INDEX IF NOT EXISTS idx_reservations_route_id ON reservations (route_id);
CREATE INDEX IF NOT EXISTS idx_reservations_driver_id ON reservations (driver_id);
CREATE INDEX IF NOT EXISTS idx_reservations_passenger_id ON reservations (passenger_id);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations (status);
CREATE INDEX IF NOT EXISTS idx_reservations_created_at ON reservations (created_at);
