-- Contract requests from the booking form (written only by the server with the service role).
CREATE TABLE IF NOT EXISTS public.contract_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  company text,
  whatsapp text NOT NULL,
  email text,
  event_type text NOT NULL,
  country text NOT NULL,
  department text NOT NULL,
  city text NOT NULL,
  venue text NOT NULL,
  address text NOT NULL,
  event_date date NOT NULL,
  start_time text NOT NULL,
  duration text NOT NULL,
  attendees text,
  notes text,
  consent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.contract_requests ENABLE ROW LEVEL SECURITY;

-- No public policies: anonymous and authenticated visitors cannot read or write this table directly.
