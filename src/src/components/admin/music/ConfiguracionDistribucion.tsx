import { useEffect, useState } from "react";
import { adminStoreDistribucionConfig, adminStoreDistribucionGuardar } from "@/lib/store-admin.functions";
import { Panel } from "../ui";
import { campo, useAccion } from "./comun";

type Settings = Awaited<ReturnType<typeof adminStoreDistribucionConfig>>;
const GROUPS = [ ["cover","Portadas"], ["preview","Adelantos"], ["audio","Audio descargable"], ["archive","Paquetes ZIP / RAR / 7Z"], ["other","Otros documentos"] ] as const;
export function ConfiguracionDistribucion() {
  const [settings,setSettings] = useState<Settings | null>(null);
  const [error,setError] = useState("");
  const { ocupado, ejecutar, aviso } = useAccion(()=>void cargar());
  async function cargar(){ try { setSettings(await adminStoreDistribucionConfig()); } catch(e){setError(e instanceof Error?e.message:"No se pudo cargar la configuración.");} }
  useEffect(()=>{void cargar();},[]);
  if(error) return <p role="alert" className="rounded-xl border border-red-300/30 p-4 text-sm text-red-200">{error}</p>;
  if(!settings) return <Panel titulo="Límites y distribución">Cargando configuración…</Panel>;
  const setLimit=(k:string,v:number)=>setSettings(s=>s?({...s,limits:{...s.limits,[k]:v}}):s);
  const setExt=(k:string,v:string)=>setSettings(s=>s?({...s,allowed_extensions:{...s.allowed_extensions,[k]:v.split(",").map(x=>x.trim().toLowerCase().replace(/^\./,"")).filter(Boolean)}}):s);
  const save=()=>void ejecutar(async()=>{await adminStoreDistribucionGuardar({data:{limits:settings.limits,allowedExtensions:settings.allowed_extensions}});},"Configuración guardada. Las validaciones se aplican en servidor.");
  return <div className="space-y-3"><Panel titulo="Límites de archivos" subtitulo="Los límites se expresan en MB. Límites editables por formato, respetando el máximo efectivo de Supabase Storage (200 MB por archivo privado en esta configuración).">
    {!settings.configured&&<p className="mb-3 rounded-xl border border-amber-300/30 bg-amber-300/5 p-3 text-xs text-amber-100">La migración de distribución aún no está aplicada. Se muestran valores predeterminados; aplica la migración antes de guardar.</p>}
    <div className="grid gap-3 sm:grid-cols-2">{GROUPS.map(([key,label])=><div key={key} className="rounded-xl border border-white/10 p-3"><label className="mb-1 block text-xs">{label} · máximo MB<input className={`${campo} mt-1`} type="number" min={1} max={key === "cover" || key === "preview" ? 30 : 200} value={Math.round(Number(settings.limits[key]??0)/1048576)} onChange={e=>setLimit(key,Math.max(1,Number(e.target.value)||1)*1048576)}/></label><label className="block text-xs text-(--cc-suave)">Extensiones permitidas<input className={`${campo} mt-1`} value={(settings.allowed_extensions[key]??[]).join(", ")} onChange={e=>setExt(key,e.target.value)}/></label></div>)}</div>
    <label className="mt-3 block text-xs">Máximo de archivos por producto<input className={`${campo} mt-1 max-w-xs`} type="number" min={1} max={500} value={settings.limits.maxFilesPerProduct} onChange={e=>setLimit("maxFilesPerProduct",Math.max(1,Math.min(500,Number(e.target.value)||1)))}/></label>
    {aviso}<button type="button" className="cc-boton cc-primario mt-3" disabled={ocupado||!settings.configured} onClick={save}>Guardar límites y formatos</button>
  </Panel><Panel titulo="Reglas de distribución" subtitulo="Comportamiento de las entregas híbridas."><ul className="list-disc space-y-2 pl-5 text-xs text-(--cc-suave)"><li>Los archivos propios permanecen en el bucket privado y se entregan mediante URL firmada temporal.</li><li>Las URLs externas solo se entregan a usuarios que hayan superado el control de acceso del producto.</li><li>Los enlaces pueden configurarse como página de descarga o descarga directa.</li><li>Una URL externa puede seguir activa aunque el proveedor la elimine; revisa periódicamente su disponibilidad.</li><li>Los límites de subida no pueden superar los límites efectivos impuestos por Supabase Storage o el plan contratado.</li></ul></Panel></div>;
}
