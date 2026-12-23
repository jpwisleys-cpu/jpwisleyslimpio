import { useEffect, useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { adminStoreEnlaceEliminar, adminStoreEnlaceGuardar, adminStoreEnlacesListar } from "@/lib/store-admin.functions";
import { Panel } from "../ui";
import { useAccion, campo } from "./comun";

type Enlace = Awaited<ReturnType<typeof adminStoreEnlacesListar>>[number];
const nuevo = { label: "", url: "", provider: "otro" as const, deliveryMode: "page" as const, accessScope: "product" as const, active: true, sortOrder: 0 };
export function EnlacesProducto({ productId, refrescar }: { productId: string; refrescar: () => void }) {
  const [items, setItems] = useState<Enlace[]>([]);
  const [form, setForm] = useState({ ...nuevo });
  const [editId, setEditId] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const { ocupado, ejecutar, aviso } = useAccion(() => void cargar());
  async function cargar() { setCargando(true); try { setItems(await adminStoreEnlacesListar({ data: { productId } })); } catch (e) { setError(e instanceof Error ? e.message : "No se pudieron cargar los enlaces."); } finally { setCargando(false); } }
  useEffect(() => { void cargar(); }, [productId]);
  const guardar = () => void ejecutar(async () => {
    await adminStoreEnlaceGuardar({ data: { ...form, ...(editId ? { id: editId } : {}), productId } });
    setForm({ ...nuevo }); setEditId(undefined); await cargar(); refrescar();
  }, editId ? "Enlace actualizado." : "Enlace agregado.");
  return <Panel titulo="Distribución externa" subtitulo="Agrega mirrors, paquetes alojados en la nube o páginas de descarga. Los enlaces se entregan solo después de validar el acceso.">
    {error && <p role="alert" className="mb-3 rounded-xl border border-red-300/30 p-3 text-xs text-red-200">{error}</p>}
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="text-xs">Nombre del recurso<input className={`${campo} mt-1`} value={form.label} maxLength={160} placeholder="Pack de samples completo" onChange={e=>setForm(v=>({...v,label:e.target.value}))}/></label>
      <label className="text-xs">URL HTTPS<input className={`${campo} mt-1`} value={form.url} type="url" placeholder="https://..." onChange={e=>setForm(v=>({...v,url:e.target.value}))}/></label>
      <label className="text-xs">Proveedor<select className={`${campo} mt-1`} value={form.provider} onChange={e=>setForm(v=>({...v,provider:e.target.value as typeof form.provider}))}>{[["google_drive","Google Drive"],["dropbox","Dropbox"],["onedrive","OneDrive"],["mega","MEGA"],["directo","Servidor directo"],["otro","Otro"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
      <label className="text-xs">Tipo de enlace<select className={`${campo} mt-1`} value={form.deliveryMode} onChange={e=>setForm(v=>({...v,deliveryMode:e.target.value as typeof form.deliveryMode}))}><option value="page">Página de descarga</option><option value="direct">Descarga directa</option></select></label>
      <label className="text-xs">Acceso requerido<select className={`${campo} mt-1`} value={form.accessScope} onChange={e=>setForm(v=>({...v,accessScope:e.target.value as typeof form.accessScope}))}><option value="product">Mismo acceso del producto</option><option value="exclusive">Solo usuarios con clave</option></select></label>
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.active} onChange={e=>setForm(v=>({...v,active:e.target.checked}))}/> Enlace activo</label>
    </div>
    <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="cc-boton cc-primario" disabled={ocupado || form.label.trim().length<2 || !form.url.trim()} onClick={guardar}><Plus size={14}/>{editId?"Guardar cambios":"Agregar enlace"}</button>{editId&&<button type="button" className="cc-boton" onClick={()=>{setEditId(undefined);setForm({...nuevo});}}>Cancelar edición</button>}</div>
    {aviso}
    <div className="mt-4 space-y-2">{cargando?<p className="text-xs text-(--cc-suave)">Cargando enlaces…</p>:items.length===0?<p className="text-xs text-(--cc-suave)">Todavía no hay enlaces externos para este producto.</p>:items.map(x=><div key={x.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs"><div className="min-w-0 flex-1"><b className="block break-words">{x.label}</b><span className="block break-all text-(--cc-suave)">{x.url}</span><span className="text-(--cc-suave)">{x.provider} · {x.delivery_mode==="direct"?"Directo":"Página"} · {x.access_scope==="exclusive"?"Solo clave":"Acceso del producto"} · {x.active?"Activo":"Pausado"}</span></div><button className="cc-boton" type="button" onClick={()=>{setEditId(x.id);setForm({label:x.label,url:x.url,provider:x.provider as typeof form.provider,deliveryMode:x.delivery_mode as typeof form.deliveryMode,accessScope:x.access_scope as typeof form.accessScope,active:x.active,sortOrder:x.sort_order});}}>Editar</button><button className="cc-boton" type="button" aria-label="Eliminar enlace" onClick={()=>{if(window.confirm(`¿Eliminar ${x.label}?`)) void ejecutar(async()=>{await adminStoreEnlaceEliminar({data:{id:x.id}});await cargar();refrescar();},"Enlace eliminado.");}}><Trash2 size={14}/></button><a href={x.url} target="_blank" rel="noopener noreferrer" aria-label="Abrir enlace de referencia" className="cc-boton"><ExternalLink size={14}/></a></div>)}</div>
  </Panel>;
}
