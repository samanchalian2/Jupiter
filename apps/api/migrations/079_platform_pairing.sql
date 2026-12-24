CREATE TABLE platform_pairing_requests (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL,
  location_id uuid NOT NULL,
  created_by uuid NOT NULL REFERENCES users(id),
  jupiter_instance text NOT NULL,
  assist_instance text NOT NULL,
  assist_client_fingerprint text NOT NULL CHECK (assist_client_fingerprint ~ '^[0-9a-f]{64}$'),
  tenant_id uuid NOT NULL,
  invite_hash text NOT NULL UNIQUE CHECK (invite_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  site_id uuid,
  resource_id uuid,
  tenant_label text CHECK (char_length(tenant_label) BETWEEN 1 AND 160),
  site_label text CHECK (char_length(site_label) BETWEEN 1 AND 160),
  resource_label text CHECK (char_length(resource_label) BETWEEN 1 AND 160),
  peer_approver uuid,
  local_approver uuid REFERENCES users(id),
  local_approved_at timestamptz,
  pair_id uuid,
  mapping_rev bigint CHECK (mapping_rev > 0),
  binding text CHECK (binding ~ '^[0-9a-f]{64}$'),
  activated_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid,
  FOREIGN KEY (organization_id,location_id) REFERENCES locations(organization_id,id),
  CHECK (expires_at > created_at),
  CHECK (num_nonnulls(consumed_at,site_id,resource_id,tenant_label,site_label,resource_label,
    peer_approver,pair_id,mapping_rev,binding) IN (0,10)),
  CHECK ((local_approver IS NULL) = (local_approved_at IS NULL)),
  CHECK ((revoked_by IS NULL) = (revoked_at IS NULL))
);
CREATE INDEX platform_pairing_org ON platform_pairing_requests(organization_id,created_at DESC);
CREATE UNIQUE INDEX platform_pairing_open_location ON platform_pairing_requests(organization_id,location_id)
  WHERE revoked_at IS NULL;
ALTER TABLE platform_pairing_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY platform_pairing_tenant ON platform_pairing_requests
  USING (organization_id=app.current_organization_id())
  WITH CHECK (organization_id=app.current_organization_id());
GRANT SELECT ON platform_pairing_requests TO jupiter_app;
GRANT INSERT (id,organization_id,location_id,created_by,jupiter_instance,assist_instance,
  assist_client_fingerprint,tenant_id,invite_hash,expires_at) ON platform_pairing_requests TO jupiter_app;
GRANT UPDATE (local_approver,local_approved_at) ON platform_pairing_requests TO jupiter_app;

-- A pairing change invalidates the operator cache under both ordinary and restricted search paths.
CREATE OR REPLACE FUNCTION app.platform_operator_reset() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.active, NEW.local_approved, NEW.peer_approved, NEW.mapping_rev, NEW.client_fingerprint,
      NEW.actor_id, NEW.location_id, NEW.source_installation, NEW.customer_ref, NEW.site_ref, NEW.service_ref)
    IS DISTINCT FROM (OLD.active, OLD.local_approved, OLD.peer_approved, OLD.mapping_rev, OLD.client_fingerprint,
      OLD.actor_id, OLD.location_id, OLD.source_installation, OLD.customer_ref, OLD.site_ref, OLD.service_ref) THEN
    DELETE FROM public.platform_operator_observations WHERE organization_id=OLD.organization_id AND pair_id=OLD.id;
  END IF;
  RETURN NEW;
END $$;

-- Only an existing approved request can create or reactivate its exact mapping.
-- The runtime role retains SELECT-only access to the underlying table.
CREATE FUNCTION app.activate_platform_pairing(request_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  p public.platform_pairing_requests%ROWTYPE;
  actor uuid;
BEGIN
  SELECT * INTO p FROM public.platform_pairing_requests
    WHERE id=request_id AND organization_id=app.current_organization_id() FOR UPDATE;
  IF NOT FOUND OR p.revoked_at IS NOT NULL OR p.consumed_at IS NULL OR p.local_approved_at IS NULL
     OR (p.activated_at IS NULL AND p.expires_at <= clock_timestamp()) THEN
    RETURN false;
  END IF;
  IF p.activated_at IS NOT NULL THEN
    RETURN EXISTS (SELECT 1 FROM public.platform_incident_pairs
      WHERE id=p.pair_id AND organization_id=p.organization_id AND active AND mapping_rev=p.mapping_rev);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.memberships m
      JOIN public.organizations o ON o.id=m.organization_id AND o.status='active'
      JOIN public.users u ON u.id=m.user_id AND u.is_active
      JOIN public.membership_roles mr ON mr.membership_id=m.id
      JOIN public.roles r ON r.id=mr.role_id AND r.code='ORG_ADMIN'
    WHERE m.organization_id=p.organization_id AND m.user_id=p.local_approver AND m.status='active'
  ) THEN RETURN false; END IF;
  IF p.mapping_rev = 1 THEN
    INSERT INTO public.users(email,display_name,password_hash,is_active,is_platform_admin)
      VALUES ('platform-' || p.pair_id::text || '@integration.invalid','پایش ژوپیتر',NULL,false,false)
      RETURNING id INTO actor;
    INSERT INTO public.platform_incident_pairs
      (id,organization_id,location_id,actor_id,source_installation,customer_ref,site_ref,service_ref,service_label,
       client_fingerprint,mapping_rev,local_approved,peer_approved,active)
      VALUES (p.pair_id,p.organization_id,p.location_id,actor,p.assist_instance,p.tenant_id::text,p.site_id::text,
        p.resource_id::text,left(p.resource_label,120),p.assist_client_fingerprint,p.mapping_rev,true,true,true);
  ELSE
    UPDATE public.platform_incident_pairs SET mapping_rev=p.mapping_rev, local_approved=true,
      peer_approved=true, active=true, service_label=left(p.resource_label,120)
      WHERE id=p.pair_id AND organization_id=p.organization_id AND location_id=p.location_id
        AND source_installation=p.assist_instance AND customer_ref=p.tenant_id::text
        AND site_ref=p.site_id::text AND service_ref=p.resource_id::text
        AND client_fingerprint=p.assist_client_fingerprint AND mapping_rev=p.mapping_rev-1 AND NOT active;
    IF NOT FOUND THEN RETURN false; END IF;
  END IF;
  UPDATE public.platform_pairing_requests SET activated_at=clock_timestamp() WHERE id=request_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION app.activate_platform_pairing(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.activate_platform_pairing(uuid) TO jupiter_app;

-- Serialize with data-plane readers by updating the mapping row they lock.
CREATE FUNCTION app.close_platform_pairing(request_id uuid, approver uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE p public.platform_pairing_requests%ROWTYPE;
BEGIN
  SELECT * INTO p FROM public.platform_pairing_requests
    WHERE id=request_id AND organization_id=app.current_organization_id() FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF p.revoked_at IS NOT NULL THEN RETURN true; END IF;
  IF p.activated_at IS NOT NULL THEN
    UPDATE public.platform_incident_pairs SET active=false
      WHERE id=p.pair_id AND organization_id=p.organization_id AND mapping_rev=p.mapping_rev;
  END IF;
  UPDATE public.platform_pairing_requests SET revoked_at=clock_timestamp(),revoked_by=approver
    WHERE id=request_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION app.close_platform_pairing(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.close_platform_pairing(uuid,uuid) TO jupiter_app;
