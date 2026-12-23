-- JP WISLEYS MUSIC MANAGER 2.0: distribución híbrida y límites configurables.
-- Migración aditiva. No altera productos, archivos, claves ni permisos existentes.
create table if not exists public.store_external_links (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.store_products(id) on delete cascade,
  label text not null check (char_length(trim(label)) between 2 and 160),
  url text not null check (url ~* '^https://'),
  provider text not null default 'otro' check (provider in ('google_drive','dropbox','onedrive','mega','directo','otro')),
  delivery_mode text not null default 'page' check (delivery_mode in ('page','direct')),
  access_scope text not null default 'product' check (access_scope in ('product','exclusive')),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists store_external_links_product_idx on public.store_external_links(product_id, active, sort_order);

create table if not exists public.store_distribution_settings (
  id smallint primary key default 1 check (id = 1),
  limits jsonb not null default '{"cover":8388608,"preview":31457280,"audio":209715200,"archive":209715200,"other":104857600,"maxFilesPerProduct":100}'::jsonb,
  allowed_extensions jsonb not null default '{"cover":["jpg","jpeg","png","webp"],"preview":["mp3","m4a","wav","ogg"],"audio":["mp3","wav","flac","aif","aiff","m4a","ogg"],"archive":["zip","rar","7z"],"other":["pdf","mp4","mov"]}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.store_distribution_settings(id) values (1) on conflict (id) do nothing;

create or replace function public.store_distribution_touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists store_external_links_touch on public.store_external_links;
create trigger store_external_links_touch before update on public.store_external_links for each row execute function public.store_distribution_touch_updated_at();

alter table public.store_external_links enable row level security;
alter table public.store_distribution_settings enable row level security;
revoke all on public.store_external_links, public.store_distribution_settings from anon, authenticated;
grant all on public.store_external_links, public.store_distribution_settings to service_role;

-- Fija el límite del bucket privado en 200 MiB si el plan del proyecto lo permite.
-- El proveedor puede imponer un límite inferior; el administrador debe respetarlo.
update storage.buckets set file_size_limit = 209715200 where id = 'store-privado';

create table if not exists public.store_external_downloads (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.store_products(id) on delete cascade,
  link_id uuid not null references public.store_external_links(id) on delete cascade,
  key_id uuid references public.store_keys(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists store_external_downloads_product_idx on public.store_external_downloads(product_id, created_at desc);
alter table public.store_external_downloads enable row level security;
revoke all on public.store_external_downloads from anon, authenticated;
grant all on public.store_external_downloads to service_role;

create table if not exists public.store_media_assets (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.store_products(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  media_role text not null default 'gallery' check (media_role in ('cover','gallery','promo','banner')),
  mime_type text,
  bytes bigint check (bytes is null or bytes >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists store_media_assets_product_idx on public.store_media_assets(product_id, media_role, sort_order);
alter table public.store_media_assets enable row level security;
revoke all on public.store_media_assets from anon, authenticated;
grant all on public.store_media_assets to service_role;
