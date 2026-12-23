-- JP WISLEYS STORE — ESQUEMA COMPLETO (base + gestión). Pegar TAL CUAL en el editor SQL de Supabase (o pedírselo a Lovable) y ejecutar UNA vez.
-- Es idempotente: se puede ejecutar de nuevo sin romper nada.

-- JP WISLEYS MULTIMEDIA STORE — esquema para aplicar DESDE LOVABLE (no copiar a supabase/migrations a mano).
-- Todas las tablas llevan RLS activado y SIN políticas: solo se accede desde funciones de servidor
-- con el cliente de servicio, igual que contact_submissions y las tablas admin_*.
-- No se guarda IP ni datos de rastreo en descargas.

CREATE OR REPLACE FUNCTION public.store_touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- Catálogo: packs, canciones, lanzamientos y colecciones
CREATE TABLE IF NOT EXISTS public.store_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{2,80}$'),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  kind text NOT NULL CHECK (kind IN ('pack','cancion','lanzamiento','coleccion')),
  access text NOT NULL DEFAULT 'gratuito' CHECK (access IN ('gratuito','exclusivo')),
  description text,
  cover_path text,
  preview_path text,
  status text NOT NULL DEFAULT 'borrador' CHECK (status IN ('borrador','publicado','archivado')),
  featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS store_products_listing_idx ON public.store_products(status, kind, sort_order);
DROP TRIGGER IF EXISTS store_products_touch ON public.store_products;
CREATE TRIGGER store_products_touch BEFORE UPDATE ON public.store_products
  FOR EACH ROW EXECUTE FUNCTION public.store_touch_updated_at();

-- Contenido de una colección
CREATE TABLE IF NOT EXISTS public.store_collection_items (
  collection_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (collection_id, product_id),
  CHECK (collection_id <> product_id)
);

-- Archivos descargables (bucket privado store-privado)
CREATE TABLE IF NOT EXISTS public.store_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  file_name text NOT NULL,
  format text,
  bytes bigint CHECK (bytes IS NULL OR bytes >= 0),
  sha256 text CHECK (sha256 IS NULL OR sha256 ~ '^[0-9a-f]{64}$'),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS store_files_product_idx ON public.store_files(product_id, sort_order);

-- Social Download Gate: acciones que se piden antes de descargar un pack gratuito
CREATE TABLE IF NOT EXISTS public.store_gate_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  network text NOT NULL CHECK (network IN ('instagram','tiktok','youtube','soundcloud','spotify','facebook','otro')),
  action text NOT NULL CHECK (action IN ('seguir','suscribirse','dar_me_gusta','compartir','guardar')),
  target_url text NOT NULL CHECK (target_url ~ '^https://'),
  sort_order integer NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS store_gate_req_product_idx ON public.store_gate_requirements(product_id, sort_order);

-- Claves individuales y qué productos desbloquean
CREATE TABLE IF NOT EXISTS public.store_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE CHECK (code_hash ~ '^[0-9a-f]{64}$'),
  code_last4 text NOT NULL CHECK (char_length(code_last4) = 4),
  label text,
  status text NOT NULL DEFAULT 'activa' CHECK (status IN ('activa','revocada')),
  expires_at timestamptz,
  max_uses integer CHECK (max_uses IS NULL OR max_uses > 0),
  uses integer NOT NULL DEFAULT 0 CHECK (uses >= 0),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.store_key_products (
  key_id uuid NOT NULL REFERENCES public.store_keys(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  PRIMARY KEY (key_id, product_id)
);

-- Solicitudes (Social Gate y acceso exclusivo) con revisión manual
CREATE TABLE IF NOT EXISTS public.store_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('social_gate','exclusivo')),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  contact text NOT NULL CHECK (char_length(trim(contact)) BETWEEN 3 AND 160),
  message text CHECK (message IS NULL OR char_length(message) <= 1000),
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','aprobada','rechazada')),
  key_id uuid REFERENCES public.store_keys(id) ON DELETE SET NULL,
  admin_note text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS store_requests_status_idx ON public.store_requests(status, created_at DESC);

-- Registro de descargas (sin IP)
CREATE TABLE IF NOT EXISTS public.store_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id uuid REFERENCES public.store_keys(id) ON DELETE SET NULL,
  product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  file_id uuid REFERENCES public.store_files(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS store_downloads_product_idx ON public.store_downloads(product_id, created_at DESC);

ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_gate_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_key_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_downloads ENABLE ROW LEVEL SECURITY;

-- Almacenamiento: portadas públicas, archivos descargables privados (solo URL firmada desde servidor)
INSERT INTO storage.buckets (id, name, public, file_size_limit) VALUES ('store-portadas','store-portadas', true, 31457280)
  ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public, file_size_limit) VALUES ('store-privado','store-privado', false, 209715200)
  ON CONFLICT (id) DO NOTHING;

-- ===== GESTIÓN AMPLIADA =====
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
