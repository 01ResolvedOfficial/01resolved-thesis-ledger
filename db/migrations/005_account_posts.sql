-- Theses posted through 01Resolved sign-in carry no wallet signature: the account's
-- access token, verified against the main API at publish time, stands in for it.
ALTER TABLE theses ALTER COLUMN signature DROP NOT NULL;
