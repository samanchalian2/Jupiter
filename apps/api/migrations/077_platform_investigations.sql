ALTER TABLE platform_incident_pairs ADD COLUMN service_label text
  CHECK (char_length(service_label) BETWEEN 1 AND 120);

CREATE TABLE platform_investigations (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL,
  ticket_id uuid NOT NULL,
  pair_id uuid NOT NULL,
  mapping_rev bigint NOT NULL CHECK (mapping_rev > 0),
  location_id uuid NOT NULL,
  actor_id uuid NOT NULL REFERENCES users(id),
  request_key uuid NOT NULL,
  event_id uuid NOT NULL UNIQUE,
  grant_id uuid NOT NULL UNIQUE,
  correlation_id uuid NOT NULL,
  request_wire bytea NOT NULL,
  request_digest text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0,
  lease uuid,
  lease_until timestamptz,
  peer_receipt_id uuid,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued','accepted','investigating','completed','insufficient','failed','expired','revoked')),
  applied_seq bigint NOT NULL DEFAULT 0,
  source_version bigint NOT NULL DEFAULT 0,
  evidence jsonb NOT NULL DEFAULT '[]',
  reason text,
  UNIQUE (id, organization_id),
  UNIQUE (organization_id, ticket_id, actor_id, request_key),
  FOREIGN KEY (organization_id,ticket_id) REFERENCES tickets(organization_id,id),
  FOREIGN KEY (pair_id,organization_id) REFERENCES platform_incident_pairs(id,organization_id),
  FOREIGN KEY (organization_id,location_id) REFERENCES locations(organization_id,id),
  CHECK ((lease IS NULL) = (lease_until IS NULL))
);
CREATE INDEX platform_investigation_ticket ON platform_investigations(organization_id,ticket_id,created_at DESC);
CREATE INDEX platform_investigation_ready ON platform_investigations(next_attempt_at) WHERE status='queued';

CREATE TABLE platform_investigation_receipts (
  organization_id uuid NOT NULL,
  investigation_id uuid NOT NULL,
  event_id uuid NOT NULL,
  effect_key uuid NOT NULL,
  delivery_seq bigint NOT NULL,
  digest text NOT NULL,
  receipt_id uuid NOT NULL DEFAULT gen_random_uuid(),
  disposition text NOT NULL CHECK (disposition IN ('applied','ignored','pending')),
  received_at timestamptz NOT NULL DEFAULT date_trunc('second',now()),
  applied_seq bigint NOT NULL,
  PRIMARY KEY (organization_id,event_id),
  UNIQUE (organization_id,effect_key),
  UNIQUE (investigation_id,delivery_seq),
  FOREIGN KEY (investigation_id,organization_id) REFERENCES platform_investigations(id,organization_id)
);

ALTER TABLE platform_investigations ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_investigation_receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY platform_investigation_tenant ON platform_investigations USING (organization_id=app.current_organization_id());
CREATE POLICY platform_investigation_receipt_tenant ON platform_investigation_receipts USING (organization_id=app.current_organization_id());
GRANT SELECT, INSERT, UPDATE ON platform_investigations,platform_investigation_receipts TO jupiter_app;
