import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminMarcarNotificaciones } from "@/lib/admin.functions";
import { useNotificaciones } from "./datos";
import { BotonSec, Cargando, ErrorCaja, Panel, Vacio, fechaHora } from "./ui";

export function Notificaciones({ irA }: { irA: (tab: "propuestas" | "mensajes") => void }) {
  const { data, error, isLoading } = useNotificaciones();
  const qc = useQueryClient();
  const marcar = useMutation({
    mutationFn: (ids?: string[]) => adminMarcarNotificaciones({ data: { ids } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "notifs"] });
    },
  });
  if (isLoading) return <Cargando />;
  if (error || !data) return <ErrorCaja error={error} />;
  return (
    <Panel
      titulo="Notificaciones"
      subtitulo={`${data.sinLeer} sin leer`}
      accion={
        <BotonSec onClick={() => marcar.mutate(undefined)} disabled={!data.sinLeer}>
          Marcar todas como leídas
        </BotonSec>
      }
    >
      {data.items.length === 0 ? (
        <Vacio texto="Cuando llegue un mensaje o una propuesta aparecerá aquí." />
      ) : (
        <ul className="space-y-2">
          {data.items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => {
                  if (!n.leida) marcar.mutate([n.id]);
                  if (n.tipo === "propuesta" || n.tipo === "mensaje")
                    irA(n.tipo === "propuesta" ? "propuestas" : "mensajes");
                }}
                aria-pressed={!n.leida}
                className="cc-ficha flex w-full items-start gap-3 p-3 text-left"
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.leida ? "bg-white/20" : "bg-(--cc-acento)"}`}
                />
                <span className="min-w-0">
                  <span className="block text-sm text-jp-hielo">{n.titulo}</span>
                  {n.detalle && (
                    <span className="block truncate text-xs text-jp-plata">{n.detalle}</span>
                  )}
                  <span className="block text-[11px] text-(--cc-suave)">{fechaHora(n.fecha)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
