-- CRM persistente para el administrador existente de JP Wisleys.
-- No crea usuarios ni modifica la autenticación/RLS de las tablas existentes.
CREATE TABLE IF NOT EXISTS public.admin_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 180),
  company text,
  phone text,
  whatsapp text,
  email text,
  city text,
  country text DEFAULT 'Colombia',
  client_type text NOT NULL DEFAULT 'otro',
  registration_type text NOT NULL DEFAULT 'manual' CHECK (registration_type IN ('manual','web')),
  source text NOT NULL DEFAULT 'otro',
  custom_source text,
  status text NOT NULL DEFAULT 'nuevo_contacto',
  notes text,
  last_contact_at timestamptz,
  merged_into uuid REFERENCES public.admin_clients(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admin_clients_type_check CHECK (client_type IN ('empresario','discoteca','promotor','organizador','empresa','particular','artista','otro')),
  CONSTRAINT admin_clients_source_check CHECK (source IN ('pagina_web','instagram','whatsapp','tiktok','facebook','referido','amistad','contacto_personal','empresario','cliente_anterior','llamada','presencial','otro')),
  CONSTRAINT admin_clients_status_check CHECK (status IN ('nuevo_contacto','cliente_potencial','en_negociacion','contratacion_confirmada','anticipo_pendiente','anticipo_recibido','evento_realizado','pago_pendiente','cliente_cancelado','cliente_recurrente'))
);

CREATE INDEX IF NOT EXISTS admin_clients_created_at_idx ON public.admin_clients(created_at DESC);
CREATE INDEX IF NOT EXISTS admin_clients_phone_idx ON public.admin_clients(phone);
CREATE INDEX IF NOT EXISTS admin_clients_whatsapp_idx ON public.admin_clients(whatsapp);
CREATE INDEX IF NOT EXISTS admin_clients_email_lower_idx ON public.admin_clients(lower(email));
CREATE INDEX IF NOT EXISTS admin_clients_status_idx ON public.admin_clients(status);

CREATE TABLE IF NOT EXISTS public.admin_client_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.admin_clients(id) ON DELETE RESTRICT,
  channel text NOT NULL DEFAULT 'nota',
  summary text NOT NULL CHECK (char_length(trim(summary)) BETWEEN 1 AND 4000),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_client_interactions_client_date_idx
  ON public.admin_client_interactions(client_id, occurred_at DESC);

-- Las tablas privadas se consultan/escriben exclusivamente desde el servidor con service role.
ALTER TABLE public.admin_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_client_interactions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.admin_clients_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS admin_clients_updated_at_trigger ON public.admin_clients;
CREATE TRIGGER admin_clients_updated_at_trigger
  BEFORE UPDATE ON public.admin_clients
  FOR EACH ROW EXECUTE FUNCTION public.admin_clients_touch_updated_at();

-- Sincroniza los formularios públicos con el CRM persistente.
-- Los registros manuales no se mezclan con analítica web; solo se registra su origen comercial.
CREATE OR REPLACE FUNCTION public.admin_sync_contact_submission_to_client()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_client_id uuid;
  v_phone text;
  v_email text;
BEGIN
  v_phone := regexp_replace(coalesce(NEW.whatsapp, ''), '[^0-9]', '', 'g');
  v_email := lower(trim(coalesce(NEW.email, '')));
  SELECT id INTO v_client_id FROM public.admin_clients c
  WHERE c.merged_into IS NULL AND (
    (v_email <> '' AND lower(coalesce(c.email, '')) = v_email) OR
    (v_phone <> '' AND regexp_replace(coalesce(nullif(c.whatsapp, ''), c.phone, ''), '[^0-9]', '', 'g') = v_phone)
  ) ORDER BY c.created_at ASC LIMIT 1;

  IF v_client_id IS NULL THEN
    INSERT INTO public.admin_clients(full_name, whatsapp, email, source, client_type, registration_type, status, last_contact_at)
    VALUES (NEW.name, nullif(NEW.whatsapp, ''), nullif(v_email, ''), 'pagina_web', 'otro', 'web', 'nuevo_contacto', NEW.created_at)
    RETURNING id INTO v_client_id;
  ELSE
    UPDATE public.admin_clients SET
      full_name = CASE WHEN full_name = '' THEN NEW.name ELSE full_name END,
      whatsapp = coalesce(nullif(whatsapp, ''), nullif(NEW.whatsapp, '')),
      email = coalesce(nullif(email, ''), nullif(v_email, '')),
      last_contact_at = greatest(coalesce(last_contact_at, NEW.created_at), NEW.created_at)
    WHERE id = v_client_id;
  END IF;

  INSERT INTO public.admin_client_interactions(client_id, channel, summary, occurred_at)
  VALUES (v_client_id, 'pagina_web', 'Nuevo mensaje desde el formulario web' || CASE WHEN coalesce(NEW.message, '') <> '' THEN ': ' || left(NEW.message, 3500) ELSE '' END, NEW.created_at);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_sync_contract_request_to_client()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_client_id uuid;
  v_phone text;
  v_email text;
BEGIN
  v_phone := regexp_replace(coalesce(NEW.whatsapp, ''), '[^0-9]', '', 'g');
  v_email := lower(trim(coalesce(NEW.email, '')));
  SELECT id INTO v_client_id FROM public.admin_clients c
  WHERE c.merged_into IS NULL AND (
    (v_email <> '' AND lower(coalesce(c.email, '')) = v_email) OR
    (v_phone <> '' AND regexp_replace(coalesce(nullif(c.whatsapp, ''), c.phone, ''), '[^0-9]', '', 'g') = v_phone)
  ) ORDER BY c.created_at ASC LIMIT 1;

  IF v_client_id IS NULL THEN
    INSERT INTO public.admin_clients(full_name, company, whatsapp, email, city, country, source, client_type, registration_type, status, last_contact_at)
    VALUES (NEW.name, nullif(NEW.company, ''), nullif(NEW.whatsapp, ''), nullif(v_email, ''), nullif(NEW.city, ''), coalesce(nullif(NEW.country, ''), 'Colombia'), 'pagina_web', 'otro', 'web', 'nuevo_contacto', NEW.created_at)
    RETURNING id INTO v_client_id;
  ELSE
    UPDATE public.admin_clients SET
      full_name = CASE WHEN full_name = '' THEN NEW.name ELSE full_name END,
      company = coalesce(nullif(company, ''), nullif(NEW.company, '')),
      whatsapp = coalesce(nullif(whatsapp, ''), nullif(NEW.whatsapp, '')),
      email = coalesce(nullif(email, ''), nullif(v_email, '')),
      city = coalesce(nullif(city, ''), nullif(NEW.city, '')),
      country = coalesce(nullif(country, ''), nullif(NEW.country, '')),
      last_contact_at = greatest(coalesce(last_contact_at, NEW.created_at), NEW.created_at)
    WHERE id = v_client_id;
  END IF;

  INSERT INTO public.admin_client_interactions(client_id, channel, summary, occurred_at)
  VALUES (v_client_id, 'pagina_web', 'Nueva solicitud de contratación web: ' || coalesce(NEW.event_type, 'Evento') || CASE WHEN coalesce(NEW.city, '') <> '' THEN ' · ' || NEW.city ELSE '' END, NEW.created_at);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS admin_contact_submission_to_client_trigger ON public.contact_submissions;
CREATE TRIGGER admin_contact_submission_to_client_trigger
  AFTER INSERT ON public.contact_submissions
  FOR EACH ROW EXECUTE FUNCTION public.admin_sync_contact_submission_to_client();

DROP TRIGGER IF EXISTS admin_contract_request_to_client_trigger ON public.contract_requests;
CREATE TRIGGER admin_contract_request_to_client_trigger
  AFTER INSERT ON public.contract_requests
  FOR EACH ROW EXECUTE FUNCTION public.admin_sync_contract_request_to_client();

-- Importa contactos históricos de formularios sin duplicar coincidencias por teléfono o correo.
INSERT INTO public.admin_clients(full_name, whatsapp, email, source, client_type, registration_type, status, last_contact_at)
SELECT s.name, nullif(s.whatsapp, ''), nullif(lower(trim(coalesce(s.email, ''))), ''),
       'pagina_web', 'otro', 'web', 'nuevo_contacto', s.created_at
FROM public.contact_submissions s
WHERE NOT EXISTS (
  SELECT 1 FROM public.admin_clients c WHERE c.merged_into IS NULL AND (
    (nullif(lower(trim(coalesce(s.email, ''))), '') IS NOT NULL AND lower(coalesce(c.email, '')) = lower(trim(s.email))) OR
    (nullif(regexp_replace(coalesce(s.whatsapp, ''), '[^0-9]', '', 'g'), '') IS NOT NULL AND
     regexp_replace(coalesce(nullif(c.whatsapp, ''), c.phone, ''), '[^0-9]', '', 'g') = regexp_replace(s.whatsapp, '[^0-9]', '', 'g'))
  )
);

INSERT INTO public.admin_clients(full_name, company, whatsapp, email, city, country, source, client_type, registration_type, status, last_contact_at)
SELECT r.name, r.company, r.whatsapp, nullif(lower(trim(coalesce(r.email, ''))), ''), r.city, coalesce(nullif(r.country, ''), 'Colombia'),
       'pagina_web', 'otro', 'web', 'nuevo_contacto', r.created_at
FROM public.contract_requests r
WHERE NOT EXISTS (
  SELECT 1 FROM public.admin_clients c WHERE c.merged_into IS NULL AND (
    (nullif(lower(trim(coalesce(r.email, ''))), '') IS NOT NULL AND lower(coalesce(c.email, '')) = lower(trim(r.email))) OR
    (nullif(regexp_replace(coalesce(r.whatsapp, ''), '[^0-9]', '', 'g'), '') IS NOT NULL AND
     regexp_replace(coalesce(nullif(c.whatsapp, ''), c.phone, ''), '[^0-9]', '', 'g') = regexp_replace(r.whatsapp, '[^0-9]', '', 'g'))
  )
);
