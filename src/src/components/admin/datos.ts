import { useQuery } from "@tanstack/react-query";
import {
  adminAnalitica,
  adminClientes,
  adminListar,
  adminNotificaciones,
} from "@/lib/admin.functions";

export const useAnalitica = (dias: number) =>
  useQuery({
    queryKey: ["admin", "analitica", dias],
    queryFn: () => adminAnalitica({ data: { dias } }),
    refetchInterval: 60_000,
    retry: false,
  });

export const useLista = (tipo: "mensajes" | "propuestas") =>
  useQuery({
    queryKey: ["admin", "lista", tipo],
    queryFn: () => adminListar({ data: { tipo } }),
    refetchInterval: 60_000,
    retry: false,
  });

export const useClientes = () =>
  useQuery({ queryKey: ["admin", "clientes"], queryFn: () => adminClientes(), retry: false });

export const useNotificaciones = () =>
  useQuery({
    queryKey: ["admin", "notifs"],
    queryFn: () => adminNotificaciones(),
    refetchInterval: 30_000,
    retry: false,
  });
