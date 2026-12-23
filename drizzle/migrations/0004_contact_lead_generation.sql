-- Lead generation minimalista para la sección «Creemos una experiencia».
-- Se conserva contact_submissions para que el panel administrativo existente siga funcionando.
ALTER TABLE public.contact_submissions
  ALTER COLUMN email DROP NOT NULL,
  ALTER COLUMN message SET DEFAULT '';

ALTER TABLE public.contact_submissions
  ADD COLUMN IF NOT EXISTS idempotency_key uuid;

CREATE UNIQUE INDEX IF NOT EXISTS contact_submissions_idempotency_key_uidx
  ON public.contact_submissions (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS contact_submissions_whatsapp_created_at_idx
  ON public.contact_submissions (whatsapp, created_at DESC);

-- RLS permanece activa y sin políticas públicas. La escritura se hace exclusivamente
-- desde el servidor mediante la clave service-role.
