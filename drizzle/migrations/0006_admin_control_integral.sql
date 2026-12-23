-- Centro de control integral JP Wisleys. Extiende el admin existente; no crea auth ni roles.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.admin_control_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource text NOT NULL CHECK (resource IN ('site_content','social_link','service','tariff','contract_template','contract','booking','event','incident','rider_item','artist_goal','growth_metric','music_release','report_note')),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 240),
  status text NOT NULL DEFAULT 'active',
  client_id uuid NULL REFERENCES public.admin_clients(id) ON DELETE SET NULL,
  related_id uuid NULL REFERENCES public.admin_control_records(id) ON DELETE SET NULL,
  event_date timestamptz NULL,
  amount numeric(14,2) NULL CHECK (amount IS NULL OR amount >= 0),
  currency text NOT NULL DEFAULT 'COP',
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  booking_status text NULL,
  event_status text NULL,
  financial_status text NULL,
  original_event_date timestamptz NULL,
  accepted_snapshot jsonb NULL,
  accepted_at timestamptz NULL,
  cancellation_responsible text NULL CHECK (cancellation_responsible IS NULL OR cancellation_responsible IN ('artist','client','mutual','external','undetermined')),
  resolution text NULL,
  reschedule_count integer NOT NULL DEFAULT 0 CHECK (reschedule_count >= 0),
  is_public boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz NULL
);
CREATE INDEX IF NOT EXISTS admin_control_records_resource_date_idx ON public.admin_control_records(resource,event_date DESC);
CREATE INDEX IF NOT EXISTS admin_control_records_client_idx ON public.admin_control_records(client_id,created_at DESC);
CREATE INDEX IF NOT EXISTS admin_control_records_related_idx ON public.admin_control_records(related_id);
CREATE INDEX IF NOT EXISTS admin_control_records_public_idx ON public.admin_control_records(resource,is_public,sort_order) WHERE archived_at IS NULL;

-- Libro de movimientos: no se actualizan ni eliminan movimientos contabilizados.
CREATE TABLE IF NOT EXISTS public.admin_money_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NULL REFERENCES public.admin_control_records(id) ON DELETE RESTRICT,
  client_id uuid NULL REFERENCES public.admin_clients(id) ON DELETE RESTRICT,
  movement_type text NOT NULL CHECK (movement_type IN ('deposit_received','balance_received','expense','refund_due','refund_paid','deposit_retained','deposit_applied','adjustment')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'COP',
  occurred_at timestamptz NOT NULL DEFAULT now(),
  reference text NULL,
  evidence_url text NULL,
  notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_money_booking_idx ON public.admin_money_movements(booking_id,occurred_at);
CREATE INDEX IF NOT EXISTS admin_money_client_idx ON public.admin_money_movements(client_id,occurred_at);

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_table text NOT NULL,
  entity_id uuid NOT NULL,
  action text NOT NULL,
  before_data jsonb,
  after_data jsonb,
  actor_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_audit_entity_idx ON public.admin_audit_log(entity_table,entity_id,created_at DESC);

-- Asegura RLS: solo funciones servidor con service-role pueden acceder.
ALTER TABLE public.admin_control_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_money_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_control_records, public.admin_money_movements, public.admin_audit_log FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_control_records_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS admin_control_records_touch ON public.admin_control_records;
CREATE TRIGGER admin_control_records_touch BEFORE UPDATE ON public.admin_control_records
FOR EACH ROW EXECUTE FUNCTION public.admin_control_records_touch_updated_at();

-- Impide mutaciones destructivas del libro financiero. Correcciones mediante ajuste compensatorio.
CREATE OR REPLACE FUNCTION public.admin_money_immutable()
RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Los movimientos financieros son inmutables; registra un movimiento compensatorio.'; END; $$;
DROP TRIGGER IF EXISTS admin_money_no_update ON public.admin_money_movements;
CREATE TRIGGER admin_money_no_update BEFORE UPDATE OR DELETE ON public.admin_money_movements
FOR EACH ROW EXECUTE FUNCTION public.admin_money_immutable();

COMMENT ON TABLE public.admin_control_records IS 'Registros operativos del centro de control JP Wisleys; el campo payload guarda atributos específicos y snapshots.';
COMMENT ON TABLE public.admin_money_movements IS 'Libro mayor append-only para anticipos, saldos, gastos, reembolsos y aplicaciones de anticipos.';
COMMENT ON TABLE public.admin_audit_log IS 'Trazabilidad de cambios administrativos.';

CREATE OR REPLACE FUNCTION public.admin_protect_accepted_contract_snapshot()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.resource = 'contract' AND OLD.status = 'accepted' AND OLD.accepted_snapshot IS DISTINCT FROM NEW.accepted_snapshot THEN
    RAISE EXCEPTION 'El snapshot de un contrato aceptado no se puede modificar; crea una adenda o nueva versión.';
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS admin_contract_snapshot_guard ON public.admin_control_records;
CREATE TRIGGER admin_contract_snapshot_guard BEFORE UPDATE ON public.admin_control_records
FOR EACH ROW EXECUTE FUNCTION public.admin_protect_accepted_contract_snapshot();
