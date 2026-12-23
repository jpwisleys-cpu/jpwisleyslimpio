import { createFileRoute } from "@tanstack/react-router";
import { AdminApp } from "@/components/admin/AdminApp";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administrador | JP WISLEYS" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminApp,
});
