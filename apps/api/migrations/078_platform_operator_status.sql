-- Add known transition times without inventing timestamps for historical deliveries.
ALTER TABLE platform_investigations ADD COLUMN delivery_changed_at timestamptz;
ALTER TABLE platform_investigations ADD COLUMN delivered_at timestamptz;
ALTER TABLE platform_investigations ADD COLUMN delivery_reason text;
ALTER TABLE platform_incident_receipts ADD COLUMN delivery_changed_at timestamptz;
ALTER TABLE platform_investigation_receipts ADD COLUMN delivery_changed_at timestamptz;

CREATE FUNCTION app.platform_review_delivery_time() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' OR (NEW.status, NEW.attempts, NEW.peer_receipt_id, NEW.delivery_reason)
    IS DISTINCT FROM (OLD.status, OLD.attempts, OLD.peer_receipt_id, OLD.delivery_reason) THEN
    NEW.delivery_changed_at := statement_timestamp();
  END IF;
  IF NEW.peer_receipt_id IS NOT NULL AND (TG_OP='INSERT' OR OLD.peer_receipt_id IS NULL) THEN
    NEW.delivered_at := statement_timestamp();
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER platform_review_delivery_time BEFORE INSERT OR UPDATE ON platform_investigations
  FOR EACH ROW EXECUTE FUNCTION app.platform_review_delivery_time();

CREATE FUNCTION app.platform_receipt_delivery_time() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' OR NEW.disposition IS DISTINCT FROM OLD.disposition THEN
    NEW.delivery_changed_at := statement_timestamp();
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER platform_incident_receipt_time BEFORE INSERT OR UPDATE ON platform_incident_receipts
  FOR EACH ROW EXECUTE FUNCTION app.platform_receipt_delivery_time();
CREATE TRIGGER platform_review_receipt_time BEFORE INSERT OR UPDATE ON platform_investigation_receipts
  FOR EACH ROW EXECUTE FUNCTION app.platform_receipt_delivery_time();

CREATE INDEX platform_incident_origin_ticket ON platform_incident_links(organization_id,ticket_id) WHERE ticket_id IS NOT NULL;
CREATE INDEX platform_review_delivery_pair ON platform_investigations(organization_id,pair_id,mapping_rev);
CREATE INDEX platform_incident_receipt_pair ON platform_incident_receipts(organization_id,pair_id,mapping_rev);

-- One observation per approved pair, invalidated by any binding or trust change.
CREATE TABLE platform_operator_observations (
  organization_id uuid NOT NULL,
  pair_id uuid NOT NULL,
  binding text NOT NULL,
  check_started_at timestamptz NOT NULL,
  checked_at timestamptz,
  last_contact_at timestamptz,
  observation jsonb,
  PRIMARY KEY (organization_id,pair_id),
  FOREIGN KEY (pair_id,organization_id) REFERENCES platform_incident_pairs(id,organization_id) ON DELETE CASCADE
);
ALTER TABLE platform_operator_observations ENABLE ROW LEVEL SECURITY;
CREATE POLICY platform_operator_tenant ON platform_operator_observations
  USING (organization_id=app.current_organization_id());
GRANT SELECT, INSERT, UPDATE, DELETE ON platform_operator_observations TO jupiter_app;

CREATE FUNCTION app.platform_operator_reset() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.active, NEW.local_approved, NEW.peer_approved, NEW.mapping_rev, NEW.client_fingerprint,
      NEW.actor_id, NEW.location_id, NEW.source_installation, NEW.customer_ref, NEW.site_ref, NEW.service_ref)
    IS DISTINCT FROM (OLD.active, OLD.local_approved, OLD.peer_approved, OLD.mapping_rev, OLD.client_fingerprint,
      OLD.actor_id, OLD.location_id, OLD.source_installation, OLD.customer_ref, OLD.site_ref, OLD.service_ref) THEN
    DELETE FROM platform_operator_observations WHERE organization_id=OLD.organization_id AND pair_id=OLD.id;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER platform_operator_reset AFTER UPDATE ON platform_incident_pairs
  FOR EACH ROW EXECUTE FUNCTION app.platform_operator_reset();
