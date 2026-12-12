-- Theses are wallet-signed and append-only. Rows are inserted once and never
-- updated or deleted: the triggers below refuse it for every role, including
-- the table owner, unless someone disables the trigger itself.

CREATE TABLE authors (
  wallet      text PRIMARY KEY,
  handle      text NOT NULL UNIQUE CHECK (handle ~ '^[a-z0-9_]{2,20}$'),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE theses (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet                text NOT NULL REFERENCES authors (wallet),
  project_slug          text NOT NULL,
  mint                  text NOT NULL,
  symbol                text NOT NULL,
  proposal_key          text,
  proposal_title        text,
  condition             text NOT NULL CHECK (condition IN ('at_or_above', 'at_or_below')),
  target_usd            numeric NOT NULL CHECK (target_usd > 0),
  check_date            date NOT NULL,
  title                 text NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  body                  text NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
  posted_at             timestamptz NOT NULL,
  message               text NOT NULL,
  signature             text NOT NULL UNIQUE,
  price_at_post         numeric NOT NULL,
  -- Position snapshot taken by the server at publish time.
  holding_at_post       numeric NOT NULL,
  cost_known_at_post    numeric NOT NULL CHECK (cost_known_at_post BETWEEN 0 AND 1),
  avg_buy_at_post       numeric,
  CHECK (check_date > (posted_at AT TIME ZONE 'UTC')::date),
  CHECK ((proposal_key IS NULL) = (proposal_title IS NULL))
);

CREATE INDEX theses_project_idx ON theses (project_slug, posted_at DESC);
CREATE INDEX theses_wallet_idx ON theses (wallet, posted_at DESC);

CREATE TABLE results (
  thesis_id       uuid PRIMARY KEY REFERENCES theses (id),
  price_at_check  numeric NOT NULL,
  result          text NOT NULL CHECK (result IN ('hit', 'missed')),
  scored_at       timestamptz NOT NULL DEFAULT now()
);

CREATE FUNCTION refuse_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only: % refused', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER theses_immutable BEFORE UPDATE OR DELETE ON theses
  FOR EACH ROW EXECUTE FUNCTION refuse_change();
CREATE TRIGGER theses_no_truncate BEFORE TRUNCATE ON theses
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_change();
CREATE TRIGGER results_immutable BEFORE UPDATE OR DELETE ON results
  FOR EACH ROW EXECUTE FUNCTION refuse_change();
CREATE TRIGGER results_no_truncate BEFORE TRUNCATE ON results
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_change();
CREATE TRIGGER authors_immutable BEFORE UPDATE OR DELETE ON authors
  FOR EACH ROW EXECUTE FUNCTION refuse_change();
CREATE TRIGGER authors_no_truncate BEFORE TRUNCATE ON authors
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_change();
