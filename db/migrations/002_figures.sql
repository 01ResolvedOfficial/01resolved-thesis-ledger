-- 01Resolved figures a thesis cites, fetched by the server at publish time:
-- {"at": ISO time, "values": [{id, label, group, format, value}]}. NULL when it cites none.
ALTER TABLE theses ADD COLUMN figures jsonb;
