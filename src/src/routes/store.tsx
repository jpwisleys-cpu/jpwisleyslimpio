import { createFileRoute } from "@tanstack/react-router";
import { StorePage } from "@/components/store/StorePage";
import { ACCESOS, TIPOS_PRODUCTO, type AccesoProducto, type TipoProducto } from "@/lib/store-tipos";

interface BusquedaStore {
  acceso?: AccesoProducto | undefined;
  tipo?: TipoProducto | undefined;
}

function Tienda() {
  const { acceso, tipo } = Route.useSearch();
  return <StorePage filtroInicial={{ acceso, tipo }} />;
}

export const Route = createFileRoute("/store")({
  // /store?acceso=gratuito&tipo=pack abre el catálogo ya filtrado; sin parámetros no cambia nada.
  validateSearch: (b: Record<string, unknown>): BusquedaStore => ({
    acceso: ACCESOS.find((a) => a === b["acceso"]),
    tipo: TIPOS_PRODUCTO.find((t) => t === b["tipo"]),
  }),
  head: () => ({
    meta: [
      { title: "JP WISLEYS MULTIMEDIA STORE" },
      {
        name: "description",
        content: "Tienda musical oficial de JP WISLEYS. Packs, lanzamientos y contenido multimedia.",
      },
      { property: "og:title", content: "JP WISLEYS MULTIMEDIA STORE" },
      {
        property: "og:description",
        content: "Explora el universo musical de JP WISLEYS.",
      },
      { name: "robots", content: "index,follow" },
    ],
  }),
  component: Tienda,
});
