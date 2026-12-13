-- Fixed-window request counts shared by every app instance. Mutable by design;
-- unlike the ledger tables, these rows expire and are cleaned up.
CREATE TABLE rate_limit_windows (
  scope             text NOT NULL,
  subject           text NOT NULL,
  window_started_at timestamptz NOT NULL,
  count             integer NOT NULL CHECK (count > 0),
  PRIMARY KEY (scope, subject, window_started_at)
);

CREATE INDEX rate_limit_windows_expiry_idx ON rate_limit_windows (window_started_at);
