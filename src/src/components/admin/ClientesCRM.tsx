import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminCRMListar,
  adminCRMCrear,
  adminCRMInteraccion,
  adminCRMFusionar,
} from "@/lib/admin.functions";
import type { ClienteCRM, FuenteClienteCRM, TipoClienteCRM } from "@/lib/admin-tipos";
import { Palanca } from "./controles";
import { BotonSec, Cargando, ErrorCaja, Insignia, Panel, Vacio, fechaHora } from "./ui";
const field =
  "w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-sm text-jp-hielo";
export function ClientesCRM() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin", "crm", "clientes"],
    queryFn: () => adminCRMListar(),
    retry: false,
  });
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [wa, setWa] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Colombia");
  const [type, setType] = useState<TipoClienteCRM>("otro");
  const [source, setSource] = useState<FuenteClienteCRM>("otro");
  const [customSource, setCustomSource] = useState("");
  const [notes, setNotes] = useState("");
  const [selected, setSelected] = useState<ClienteCRM | null>(null);
  const [note, setNote] = useState("");
  const [mergeId, setMergeId] = useState("");
  const [vista, setVista] = useState<"directorio" | "nuevo">("directorio");
  const [busca, setBusca] = useState("");
  const texto = busca.trim().toLowerCase();
  const filas = (q.data ?? []).filter(
    (c: ClienteCRM) => !texto || JSON.stringify(c).toLowerCase().includes(texto),
  );
  const crear = useMutation({
    mutationFn: () =>
      adminCRMCrear({
        data: {
          full_name: name,
          company,
          phone,
          whatsapp: wa,
          email,
          city,
          country,
          client_type: type,
          source,
          custom_source: customSource,
          status: "nuevo_contacto",
          notes,
        },
      }),
    onSuccess: async () => {
      setName("");
      setCompany("");
      setPhone("");
      setWa("");
      setEmail("");
      setCity("");
      setNotes("");
      await qc.invalidateQueries({ queryKey: ["admin", "crm", "clientes"] });
    },
  });
  const selectedId = selected?.id;
  const addNote = useMutation({
    mutationFn: () => {
      if (!selectedId) throw new Error("Selecciona un cliente antes de añadir una nota.");
      return adminCRMInteraccion({
        data: { clientId: selectedId, channel: "nota", summary: note },
      });
    },
    onSuccess: async () => {
      setNote("");
      await qc.invalidateQueries({ queryKey: ["admin", "crm", "clientes"] });
    },
  });
  const merge = useMutation({
    mutationFn: () => {
      if (!selectedId) throw new Error("Selecciona un cliente antes de fusionar fichas.");
      return adminCRMFusionar({ data: { keepId: selectedId, mergeId } });
    },
    onSuccess: async () => {
      setMergeId("");
      setSelected(null);
      await qc.invalidateQueries({ queryKey: ["admin", "crm", "clientes"] });
    },
  });
  return (
    <div className="space-y-4">
      <Palanca
        etiqueta="Secciones de clientes"
        opciones={[
          ["directorio", "Directorio"],
          ["nuevo", "Nuevo cliente"],
        ]}
        valor={vista}
        onCambiar={setVista}
      />
      <Panel
        className={vista === "nuevo" ? "" : "hidden"}
        titulo="Registrar nuevo cliente"
        subtitulo="Ficha persistente con detección preventiva de duplicados."
      >
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            crear.mutate();
          }}
        >
          <input
            required
            minLength={2}
            maxLength={180}
            className={field}
            placeholder="Nombre completo"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className={field}
            placeholder="Empresa"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
          <input
            className={field}
            placeholder="Teléfono"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <input
            className={field}
            placeholder="WhatsApp"
            value={wa}
            onChange={(e) => setWa(e.target.value)}
          />
          <input
            type="email"
            className={field}
            placeholder="Correo"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className={field}
            placeholder="Ciudad"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <input
            className={field}
            placeholder="País"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          />
          <select
            className={field}
            value={type}
            onChange={(e) => setType(e.target.value as TipoClienteCRM)}
          >
            {[
              "empresario",
              "discoteca",
              "promotor",
              "organizador",
              "empresa",
              "particular",
              "artista",
              "otro",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            className={field}
            value={source}
            onChange={(e) => setSource(e.target.value as FuenteClienteCRM)}
          >
            {[
              "pagina_web",
              "instagram",
              "whatsapp",
              "tiktok",
              "facebook",
              "referido",
              "amistad",
              "contacto_personal",
              "empresario",
              "cliente_anterior",
              "llamada",
              "presencial",
              "otro",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          {source === "otro" && (
            <input
              className={field}
              placeholder="Origen personalizado"
              value={customSource}
              onChange={(e) => setCustomSource(e.target.value)}
            />
          )}
          <textarea
            className={field + " sm:col-span-2 lg:col-span-3"}
            rows={2}
            placeholder="Observaciones internas"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <button
            disabled={crear.isPending}
            className="cc-boton cc-primario sm:col-span-2 lg:col-span-3"
          >
            {crear.isPending ? "Guardando…" : "Registrar cliente"}
          </button>
          {crear.error && (
            <div className="sm:col-span-2 lg:col-span-3">
              <ErrorCaja error={crear.error} />
            </div>
          )}
        </form>
      </Panel>
      <Panel
        className={vista === "directorio" ? "" : "hidden"}
        titulo="CRM · Clientes"
        subtitulo="Fichas persistentes separadas de la atribución de tráfico web."
      >
        {q.isLoading ? (
          <Cargando />
        ) : q.error ? (
          <ErrorCaja error={q.error} />
        ) : !q.data?.length ? (
          <Vacio texto="Todavía no hay fichas persistentes." />
        ) : (
          <div className="overflow-x-auto">
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nombre, ciudad, teléfono…"
              aria-label="Buscar cliente"
              className="mb-3 w-full px-4 py-2.5 text-sm"
            />
            <table className="w-full min-w-[850px] text-left text-xs">
              <thead className="text-[10px] uppercase text-(--cc-suave)">
                <tr>
                  <th className="py-2">Cliente</th>
                  <th>Contacto</th>
                  <th>Ubicación</th>
                  <th>Origen</th>
                  <th>Estado</th>
                  <th>Último contacto</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filas.map((c: ClienteCRM) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-3 text-jp-hielo">
                      {c.nombre}
                      <span className="block text-(--cc-suave)">{c.empresa}</span>
                    </td>
                    <td className="pr-3 text-jp-plata">
                      {c.whatsapp || c.telefono || "—"}
                      <span className="block text-(--cc-suave)">{c.correo}</span>
                    </td>
                    <td className="pr-3 text-jp-plata">
                      {c.ciudad || "—"}, {c.pais}
                    </td>
                    <td className="pr-3 text-jp-plata">{c.fuentePersonalizada || c.fuente}</td>
                    <td className="pr-3">
                      <Insignia texto={c.estado} />
                    </td>
                    <td className="pr-3 text-(--cc-suave)">{fechaHora(c.ultimaActividad)}</td>
                    <td>
                      <BotonSec onClick={() => setSelected(c)}>Abrir</BotonSec>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      {selected && vista === "directorio" && (
        <Panel titulo={selected.nombre} subtitulo="Ficha CRM">
          <div className="grid gap-2 text-sm text-jp-plata sm:grid-cols-2">
            <p>Empresa: {selected.empresa || "—"}</p>
            <p>Correo: {selected.correo || "—"}</p>
            <p>WhatsApp: {selected.whatsapp || "—"}</p>
            <p>Tipo: {selected.tipo}</p>
            <p>Registro: {selected.registro}</p>
            <p>Origen: {selected.fuente}</p>
            <p className="sm:col-span-2">Notas: {selected.notas || "—"}</p>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
            <input
              className={field}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Añadir interacción o nota cronológica"
            />
            <button
              disabled={!note.trim() || addNote.isPending}
              onClick={() => addNote.mutate()}
              className="cc-boton "
            >
              Añadir nota
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <select
              className={field + " max-w-md"}
              value={mergeId}
              onChange={(e) => setMergeId(e.target.value)}
            >
              <option value="">Fusionar otra ficha duplicada en esta</option>
              {(q.data ?? [])
                .filter((c: ClienteCRM) => c.id !== selected.id)
                .map((c: ClienteCRM) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} · {c.whatsapp || c.correo}
                  </option>
                ))}
            </select>
            <BotonSec
              disabled={!mergeId || merge.isPending}
              onClick={() => {
                if (
                  confirm("La ficha secundaria y sus referencias pasarán a esta ficha. ¿Continuar?")
                )
                  merge.mutate();
              }}
            >
              Fusionar duplicado
            </BotonSec>
            <BotonSec onClick={() => setSelected(null)}>Cerrar</BotonSec>
          </div>
          {addNote.error && <ErrorCaja error={addNote.error} />}{" "}
          {merge.error && <ErrorCaja error={merge.error} />}
        </Panel>
      )}
    </div>
  );
}
