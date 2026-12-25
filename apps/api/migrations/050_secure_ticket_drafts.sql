CREATE TABLE ticket_draft_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  draft_key text NOT NULL CHECK (char_length(draft_key) BETWEEN 8 AND 180),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, created_by_user_id, draft_key)
);
CREATE INDEX ticket_draft_snapshots_expiry ON ticket_draft_snapshots(expires_at);
ALTER TABLE ticket_draft_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY ticket_draft_snapshots_tenant ON ticket_draft_snapshots
  USING (organization_id = app.current_organization_id())
  WITH CHECK (organization_id = app.current_organization_id());
GRANT SELECT, INSERT, UPDATE, DELETE ON ticket_draft_snapshots TO jupiter_app;
