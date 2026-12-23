-- Administrador y avisos por WhatsApp.
-- Aplicar desde Lovable (la base de datos la gestiona Lovable; ver AGENTS.md).

-- Solicitudes de contratación: estado de gestión, aviso por WhatsApp y presupuesto calculado en el servidor.
ALTER TABLE public.contract_requests
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'nuevo',
  ADD COLUMN IF NOT EXISTS whatsapp_sent boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS budget_total bigint,
  ADD COLUMN IF NOT EXISTS tariff text;

ALTER TABLE public.contract_requests DROP CONSTRAINT IF EXISTS contract_requests_status_check;
ALTER TABLE public.contract_requests
  ADD CONSTRAINT contract_requests_status_check CHECK (status IN ('nuevo', 'contactado', 'confirmado', 'descartado'));

-- Mensajes de contacto: ya no se pide correo, se pide WhatsApp.
ALTER TABLE public.contact_submissions ALTER COLUMN email DROP NOT NULL;
ALTER TABLE public.contact_submissions
  ADD COLUMN IF NOT EXISTS whatsapp text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'nuevo',
  ADD COLUMN IF NOT EXISTS whatsapp_sent boolean NOT NULL DEFAULT false;

ALTER TABLE public.contact_submissions DROP CONSTRAINT IF EXISTS contact_submissions_status_check;
ALTER TABLE public.contact_submissions
  ADD CONSTRAINT contact_submissions_status_check CHECK (status IN ('nuevo', 'contactado', 'confirmado', 'descartado'));

CREATE INDEX IF NOT EXISTS contract_requests_created_at_idx ON public.contract_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS contact_submissions_created_at_idx ON public.contact_submissions (created_at DESC);
-- Sin políticas públicas: solo el servidor (service role) lee y escribe estas tablas.
