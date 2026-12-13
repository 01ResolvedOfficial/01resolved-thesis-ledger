-- Images shown in theses, named by the SHA-256 of their bytes. A thesis body cites one as
-- ![alt](img:<sha256>), so the wallet's signature over the body covers the exact image.
-- Append-only like the theses that cite them.
CREATE TABLE images (
  hash        text PRIMARY KEY CHECK (hash ~ '^[0-9a-f]{64}$'),
  mime        text NOT NULL CHECK (mime IN ('image/png', 'image/jpeg', 'image/webp', 'image/gif')),
  bytes       bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 716800),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER images_immutable BEFORE UPDATE OR DELETE ON images
  FOR EACH ROW EXECUTE FUNCTION refuse_change();
CREATE TRIGGER images_no_truncate BEFORE TRUNCATE ON images
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_change();
