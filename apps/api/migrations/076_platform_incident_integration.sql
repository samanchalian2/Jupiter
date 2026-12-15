-- The principal is a disabled directory record used only as a ticket requester.
CREATE TABLE platform_incident_pairs (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  location_id uuid NOT NULL,
  actor_id uuid NOT NULL REFERENCES users(id),
  source_installation text NOT NULL,
  customer_ref text NOT NULL,
  site_ref text NOT NULL,
  service_ref text NOT NULL,
  client_fingerprint text NOT NULL CHECK (client_fingerprint ~ '^[0-9a-f]{64}$'),
  mapping_rev bigint NOT NULL CHECK (mapping_rev > 0),
  local_approved boolean NOT NULL DEFAULT false,
  peer_approved boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT false,
  UNIQUE (id, organization_id),
  FOREIGN KEY (organization_id, location_id) REFERENCES locations(organization_id, id)
);
CREATE UNIQUE INDEX platform_incident_active_source ON platform_incident_pairs(source_installation, customer_ref, site_ref)
  WHERE active;
CREATE UNIQUE INDEX platform_incident_active_location ON platform_incident_pairs(organization_id, location_id)
  WHERE active;

CREATE TABLE platform_incident_links (
  organization_id uuid NOT NULL REFERENCES organizations(id),
  source_installation text NOT NULL,
  customer_ref text NOT NULL,
  aggregate_id uuid NOT NULL,
  location_id uuid NOT NULL,
  service_ref text NOT NULL,
  ticket_id uuid,
  applied_seq bigint NOT NULL DEFAULT 0,
  source_version bigint NOT NULL DEFAULT 0,
  technical_state text,
  technical_evidence jsonb,
  PRIMARY KEY (organization_id, source_installation, customer_ref, aggregate_id),
  FOREIGN KEY (organization_id, location_id) REFERENCES locations(organization_id, id),
  FOREIGN KEY (organization_id, ticket_id) REFERENCES tickets(organization_id, id)
);

CREATE TABLE platform_incident_receipts (
  organization_id uuid NOT NULL,
  pair_id uuid NOT NULL,
  mapping_rev bigint NOT NULL,
  source_installation text NOT NULL,
  customer_ref text NOT NULL,
  aggregate_id uuid NOT NULL,
  event_id uuid NOT NULL,
  effect_key uuid NOT NULL,
  delivery_seq bigint NOT NULL,
  receipt_id uuid NOT NULL DEFAULT gen_random_uuid(),
  digest text NOT NULL,
  disposition text NOT NULL CHECK (disposition IN ('applied','ignored','pending')),
  local_ref uuid,
  applied_seq bigint NOT NULL,
  received_at timestamptz NOT NULL DEFAULT date_trunc('second', now()),
  PRIMARY KEY (organization_id, source_installation, customer_ref, event_id),
  UNIQUE (organization_id, source_installation, customer_ref, effect_key),
  UNIQUE (organization_id, source_installation, customer_ref, aggregate_id, delivery_seq),
  FOREIGN KEY (pair_id, organization_id) REFERENCES platform_incident_pairs(id, organization_id),
  FOREIGN KEY (organization_id, local_ref) REFERENCES tickets(organization_id, id)
);

-- All replicas use the same nonce ledger. A failed operation requires a new attempt.
CREATE TABLE platform_incident_attempts (
  client_fingerprint text NOT NULL,
  id uuid NOT NULL,
  forget_at timestamptz NOT NULL,
  PRIMARY KEY (client_fingerprint, id)
);
CREATE INDEX platform_incident_attempt_expiry ON platform_incident_attempts(forget_at);

ALTER TABLE platform_incident_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_incident_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_incident_receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY platform_pair_tenant ON platform_incident_pairs USING (organization_id=app.current_organization_id());
CREATE POLICY platform_link_tenant ON platform_incident_links USING (organization_id=app.current_organization_id());
CREATE POLICY platform_receipt_tenant ON platform_incident_receipts USING (organization_id=app.current_organization_id());
GRANT SELECT ON platform_incident_pairs TO jupiter_app;
GRANT SELECT, INSERT, UPDATE ON platform_incident_links, platform_incident_receipts TO jupiter_app;
