-- Enlace externo principal por producto. No expone el contenido directamente:
-- la capa de entrega debe comprobar primero el acceso del usuario.
create table if not exists public.store_external_links (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.store_products(id) on delete cascade,
  label text not null default 'Descarga externa',
  url text not null,
  provider text not null default 'otro'
    check (provider in ('google_drive', 'dropbox', 'otro')),
  delivery_mode text not null default 'direct'
    check (delivery_mode in ('direct', 'page')),
  access_scope text not null default 'product',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_external_links_https check (url ~* '^https://')
);

alter table public.store_external_links enable row level security;
-- Sin políticas para clientes: el acceso se realiza exclusivamente desde funciones
-- de servidor protegidas por requireAdmin o por el flujo autorizado de distribución.
