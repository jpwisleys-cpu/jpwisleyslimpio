import { useEffect, useId, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { onConsentChange, readChoice, saveChoices } from "@/lib/consent";
import { useControlMovimientoJP } from "./AnimacionesJP";

const INTERRUPTOR =
  "data-[state=checked]:bg-jp-champan data-[state=unchecked]:bg-white/20 focus-visible:ring-jp-champan focus-visible:ring-offset-jp-negro";

function Fila({
  titulo,
  detalle,
  activo,
  onCambio,
  desactivado = false,
}: {
  titulo: string;
  detalle?: string;
  activo: boolean;
  onCambio: (activo: boolean) => void;
  desactivado?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl px-4 py-3">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-sm uppercase tracking-[0.2em] text-jp-hielo">{titulo}</span>
        {detalle ? <span className="mt-1 block text-xs text-jp-plata">{detalle}</span> : null}
      </label>
      <Switch
        id={id}
        checked={activo}
        onCheckedChange={onCambio}
        disabled={desactivado}
        className={INTERRUPTOR}
      />
    </div>
  );
}

/** Interruptores del menú lateral: animaciones y cookies de análisis. */
export function AjustesMenu() {
  const { activo: animaciones, cambiar } = useControlMovimientoJP();
  const [analisis, setAnalisis] = useState(false);
  const [senalPrivacidad, setSenalPrivacidad] = useState(false);

  useEffect(() => {
    const leer = () => {
      setAnalisis(readChoice("analytics") === "granted");
      setSenalPrivacidad(
        (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true,
      );
    };
    leer();
    return onConsentChange(leer);
  }, []);

  return (
    <div className="mt-6 border-t border-white/10 pt-4">
      <p className="px-4 pb-1 text-[10px] uppercase tracking-[0.25em] text-jp-champan">Ajustes</p>
      <Fila
        titulo="Animaciones"
        detalle={animaciones ? "Activadas" : "Pausadas"}
        activo={animaciones}
        onCambio={cambiar}
      />
      <Fila
        titulo="Cookies de análisis"
        detalle={
          senalPrivacidad
            ? "Tu navegador envía una señal de privacidad: permanecen desactivadas."
            : analisis
              ? "Permitidas"
              : "No permitidas"
        }
        activo={analisis && !senalPrivacidad}
        desactivado={senalPrivacidad}
        onCambio={(permitir) => saveChoices({ analytics: permitir ? "granted" : "denied" })}
      />
    </div>
  );
}
