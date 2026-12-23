import { useState } from "react";
import { adminEntrar } from "@/lib/admin-clave.functions";
import { guardarTokenAdmin } from "@/lib/admin-sesion";
import { Logo } from "@/components/jp/ui-jp";

/** Acceso con la llave maestra (secreto JP_MASTER_KEY). */
export function AdminLogin({
  onEntrar,
  onVistaPrevia,
}: {
  onEntrar: () => void;
  onVistaPrevia?: () => void;
}) {
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState<"idle" | "enviando" | "error">("idle");
  const [msg, setMsg] = useState("");

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEstado("enviando");
    try {
      const r = await adminEntrar({ data: { clave } });
      if (r.ok) {
        guardarTokenAdmin(r.token, r.expira);
        setClave("");
        onEntrar();
        return;
      }
      setEstado("error");
      setMsg(
        r.motivo === "bloqueado"
          ? "Demasiados intentos. Espera 15 minutos."
          : r.motivo === "no-configurado"
            ? "Falta el secreto JP_MASTER_KEY (mínimo 10 caracteres)."
            : "Llave incorrecta.",
      );
    } catch {
      setEstado("error");
      setMsg("No se pudo conectar. Inténtalo de nuevo.");
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-6">
        <Logo />
      </div>
      <p className="text-[11px] uppercase tracking-[0.35em] text-(--cc-acento)">Acceso privado</p>
      <h1 className="font-display mt-2 text-3xl font-bold uppercase tracking-tight text-jp-hielo">
        Administrador
      </h1>
      <form onSubmit={enviar} className="cc-panel mt-6 space-y-3 p-5">
        <label className="block text-xs text-(--cc-suave)">
          Llave maestra
          <input
            type="password"
            required
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            autoComplete="current-password"
            className="mt-1 w-full px-3 py-3 text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={estado === "enviando"}
          className="cc-boton cc-primario w-full"
        >
          {estado === "enviando" ? "Entrando…" : "Entrar"}
        </button>
        {estado === "error" && (
          <p role="alert" className="text-sm text-red-300">
            {msg}
          </p>
        )}
      </form>
      {onVistaPrevia && (
        <button type="button" onClick={onVistaPrevia} className="cc-boton mt-4 w-full">
          Ver vista previa con datos de ejemplo
        </button>
      )}
    </div>
  );
}
