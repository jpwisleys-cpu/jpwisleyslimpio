<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- Contact submissions use a shared Zod schema and a POST server function; insert with the server client into the private RLS-enabled table, then notify the owner, so delivery failure never loses the request.
- Contact and booking submissions are saved first (server client, private RLS table) and then sent to the owner's WhatsApp by `whatsapp.server.ts` (CallMeBot or WhatsApp Cloud API, chosen by secrets); if delivery fails the request is never lost and the visitor gets a wa.me fallback button. Email is not used anywhere.
- There are two admin entrances. (1) The dashboard at `/admin` (`src/components/admin/*`, `admin.functions.ts`): login with the `JP_MASTER_KEY` secret, validated server-side through signed 8-hour HMAC tokens by `requireAdmin`. The current code does not use Supabase magic-link authentication or the `ADMIN_EMAILS` allowlist. It shows analytics, proposals, messages, clients and notifications. (2) The legacy in-page panel (`AdminPanel.tsx`, footer link or `#admin`), gated by the `JP_MASTER_KEY` secret through signed 8-hour tokens in `admin.server.ts` and `admin-clave.functions.ts`; it keeps «reenviar WhatsApp» and «eliminar». Every admin server function must verify its credential first.
- Anonymous visit tracking (`Rastreo.tsx`, `rastreo.ts`, `rastreo.functions.ts`) stores no IP, honours Do Not Track and never runs on `/admin`. Forms save through `insertarConOrigen` (`admin-servidor.server.ts`) so each lead keeps its origin and falls back to saving without it if the admin migration is not applied yet. `docs/admin-migracion.sql` is applied by Lovable, not by hand.
- Use Seccion and EncabezadoSeccion for consistent compact spacing across the site; keep set cards focused on their SoundCloud player rather than empty decorative covers.
- Social links come from datos-jp; IconoRed uses Simple Icons paths with brand colors on a frosted wrapper, so every surface shares the same marks.
- SoundCloud latest publications use the official public user widget, while curated highlights keep their individual track URLs; this updates the feed without changing older track ownership or requiring account credentials.
- Keep decorative motion in AnimacionesJP with scoped, cleaned-up browser effects and a shared motion context; this makes pause and reduced-motion preferences apply to lighting, parallax, previews and the footer marquee without changing forms.
- GA4 uses the linked public Measurement ID and initializes once after analytics consent allows it; enhanced measurement owns route page views, custom events never contain form values, and admin/DNT traffic is excluded. Use the shared consent module for optional tracking so preferences apply across tabs.
