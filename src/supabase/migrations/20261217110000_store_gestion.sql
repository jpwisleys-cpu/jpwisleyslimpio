-- Ampliación ADITIVA de la tienda: ajustes, ficha ampliada, historial y estado "en revisión".
-- Requiere haber aplicado antes docs/STORE-SCHEMA-PARA-LOVABLE.sql. Aplicar desde Lovable.
-- Sin políticas RLS a propósito: solo el servidor (service role) accede.

CREATE TABLE IF NOT EXISTS public.store_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  borrador jsonb NOT NULL DEFAULT '{}'::jsonb,
  publicado jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.store_product_meta (
  product_id uuid PRIMARY KEY REFERENCES public.store_products(id) ON DELETE CASCADE,
  artista text NOT NULL DEFAULT '',
  etiquetas text NOT NULL DEFAULT '',
  lanzamiento date,
  resumen text NOT NULL DEFAULT '',
  promo text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.store_admin_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  accion text NOT NULL,
  elemento text NOT NULL DEFAULT '',
  resultado text NOT NULL CHECK (resultado IN ('ok','error')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.store_activations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id uuid NOT NULL REFERENCES public.store_keys(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_product_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_admin_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_activations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.store_settings, public.store_product_meta, public.store_admin_log, public.store_activations FROM anon, authenticated;
GRANT ALL ON public.store_settings, public.store_product_meta, public.store_admin_log, public.store_activations TO service_role;

ALTER TABLE public.store_requests DROP CONSTRAINT IF EXISTS store_requests_status_check;
ALTER TABLE public.store_requests ADD CONSTRAINT store_requests_status_check
  CHECK (status IN ('pendiente','en_revision','aprobada','rechazada'));
