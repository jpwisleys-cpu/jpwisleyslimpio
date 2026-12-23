-- MÓDULO DE ADMINISTRADOR · JP WISLEYS (versión unificada con el proyecto actual)
-- Pégaselo a Lovable ("aplica esta migración en la base de datos") o ejecútalo en el SQL Editor de Supabase.
-- Todas las tablas quedan con RLS activado y SIN políticas públicas: solo el servidor (service role) las lee o escribe.

create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  visitor_id text not null,
  session_id text not null,
  path text not null default '/',
  referrer text,
  referrer_host text,
  source text not null default 'directo',
  utm_source text, utm_medium text, utm_campaign text,
  device text, browser text, os text,
  country text, city text, language text,
  screen_w integer,
  created_at timestamptz not null default now()
);
create index if not exists site_visits_created_idx on public.site_visits (created_at desc);
create index if not exists site_visits_visitor_idx on public.site_visits (visitor_id);
alter table public.site_visits enable row level security;

create table if not exists public.site_events (
  id uuid primary key default gen_random_uuid(),
  visitor_id text not null,
  session_id text not null,
  event text not null,
  label text,
  path text,
  created_at timestamptz not null default now()
);
create index if not exists site_events_created_idx on public.site_events (created_at desc);
alter table public.site_events enable row level security;

create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null,            -- 'mensaje' | 'propuesta' | 'sistema'
  title text not null,
  body text,
  ref_id uuid,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists admin_notifications_created_idx on public.admin_notifications (created_at desc);
alter table public.admin_notifications enable row level security;

-- Mensajes (formulario de contacto): estado y notas del administrador
alter table public.contact_submissions
  add column if not exists status text not null default 'nuevo',   -- nuevo | leido | respondido | archivado
  add column if not exists read_at timestamptz,
  add column if not exists admin_notes text,
  add column if not exists visitor_id text;

-- Propuestas (solicitudes de contratación): embudo comercial
alter table public.contract_requests
  add column if not exists status text not null default 'nuevo',   -- nuevo | contactado | cotizado | confirmado | perdido
  add column if not exists read_at timestamptz,
  add column if not exists admin_notes text,
  add column if not exists quote_amount numeric,
  add column if not exists visitor_id text;

-- ---------------------------------------------------------------------------------
-- UNIFICACIÓN: el proyecto ya tenía restricciones CHECK de estado (nuevo | contactado | confirmado | descartado).
-- El administrador nuevo usa más estados, así que se amplían (sin perder los existentes).
-- Es seguro ejecutarlo varias veces.
-- ---------------------------------------------------------------------------------
alter table public.contact_submissions drop constraint if exists contact_submissions_status_check;
alter table public.contact_submissions
  add constraint contact_submissions_status_check
  check (status in ('nuevo','contactado','leido','respondido','confirmado','descartado','archivado'));

alter table public.contract_requests drop constraint if exists contract_requests_status_check;
alter table public.contract_requests
  add constraint contract_requests_status_check
  check (status in ('nuevo','contactado','cotizado','confirmado','perdido','descartado'));

-- Índices para el rastreo de origen por visitante
create index if not exists contact_submissions_visitor_idx on public.contact_submissions (visitor_id);
create index if not exists contract_requests_visitor_idx on public.contract_requests (visitor_id);

-- Defensa en profundidad: solo el servidor (service_role) toca estas tablas.
revoke all on public.site_visits, public.site_events, public.admin_notifications from anon, authenticated;
revoke all on public.contact_submissions, public.contract_requests, public.admin_clients, public.admin_client_interactions,
  public.admin_money_movements, public.admin_audit_log, public.admin_control_history from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.admin_control_records from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.jp_public_content from anon, authenticated;
