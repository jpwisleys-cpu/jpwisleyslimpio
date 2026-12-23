import { useEffect, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { adminStoreDistribucionConfig, adminStoreMediaConfirmar, adminStoreMediaEliminar, adminStoreMediaListar, adminStoreMediaUrlSubida } from "@/lib/store-admin.functions";
import { Panel } from "../ui";
import { useAccion } from "./comun";

type Media = Awaited<ReturnType<typeof adminStoreMediaListar>>[number];
export function MediosAdicionales({ productId }: { productId: string }) {
  const [items,setItems] = useState<Media[]>([]);
  const [error,setError] = useState("");
  const [progreso,setProgreso] = useState("");
  const { ocupado, ejecutar, aviso } = useAccion(()=>void cargar());
  async function cargar(){ try { setItems(await adminStoreMediaListar({data:{productId}})); } catch(e){setError(e instanceof Error?e.message:"No se pudieron cargar las imágenes.");} }
  useEffect(()=>{void cargar();},[productId]);
  const subir=async(files:File[])=>{
    setError("");
    const config=await adminStoreDistribucionConfig();
    try { for(const [i,file] of files.entries()){
      const ext=file.name.split(".").pop()?.toLowerCase()??"";
      if(!(config.allowed_extensions.cover??[]).includes(ext)) throw new Error(`Formato no permitido: ${file.name}`);
      if(file.size>Number(config.limits.cover)) throw new Error(`${file.name} supera el límite de portada configurado.`);
      setProgreso(`${i+1}/${files.length}: ${file.name}`);
      const signed=await adminStoreMediaUrlSubida({data:{productId,fileName:file.name}});
      const uploaded=await supabase.storage.from(signed.bucket).uploadToSignedUrl(signed.path,signed.token,file,file.type?{contentType:file.type}:undefined);
      if(uploaded.error) throw new Error(`No se pudo subir ${file.name}.`);
      await adminStoreMediaConfirmar({data:{productId,path:signed.path,fileName:file.name,bytes:file.size,mimeType:file.type||"application/octet-stream"}});
    }
    await cargar();
    } finally { setProgreso(""); }
  };
  return <Panel titulo="Galería de carátulas e imágenes" subtitulo="Añade imágenes adicionales sin reemplazar la portada principal del producto.">
    {error&&<p role="alert" className="mb-2 text-xs text-red-200">{error}</p>}
    <label className="cc-boton inline-flex cursor-pointer items-center gap-2"><ImagePlus size={14}/>Agregar imágenes<input className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" disabled={ocupado} onChange={e=>{const f=[...(e.target.files??[])];e.target.value="";if(f.length)void ejecutar(()=>subir(f),"Imágenes agregadas.");}}/></label>
    {progreso&&<p role="status" className="mt-2 text-xs text-cyan-200"><Upload size={12} className="mr-1 inline"/>{progreso}</p>}{aviso}
    {items.length>0?<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{items.map(item=><div key={item.id} className="overflow-hidden rounded-xl border border-white/10 bg-black/20"><img src={item.url??""} alt={item.nombre} loading="lazy" className="aspect-square w-full object-cover"/><div className="flex items-center gap-2 p-2"><span className="min-w-0 flex-1 truncate text-[11px]">{item.nombre}</span><button type="button" aria-label={`Eliminar ${item.nombre}`} className="text-red-300" disabled={ocupado} onClick={()=>{if(window.confirm(`¿Eliminar ${item.nombre}?`))void ejecutar(()=>adminStoreMediaEliminar({data:{id:item.id}}),"Imagen eliminada.");}}><Trash2 size={14}/></button></div></div>)}</div>:<p className="mt-3 text-xs text-(--cc-suave)">No hay imágenes adicionales.</p>}
  </Panel>;
}
