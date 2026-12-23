import { createContext, useContext } from "react";
import {
  storeActivarClave,
  storeArchivosLibres,
  storeBiblioteca,
  storeCatalogo,
  storeDescargarConClave,
  storeDescargarLibre,
  storeEnlacesLibres,
  storeRegistrarClickEnlace,
  storeSolicitar,
} from "./store.functions";
import type { BibliotecaRespuesta, CatalogoRespuesta, EvidenciaSolicitud, StoreArchivo, StoreEnlaceExterno } from "./store-tipos";

export type RespDescarga = { ok: true; url: string; nombre: string } | { ok: false; error: string };

/** Todo lo que la tienda pide al servidor. El modo demo lo sustituye por una versión local sin base de datos. */
export interface StoreApi {
  demo: boolean;
  catalogo(): Promise<CatalogoRespuesta>;
  biblioteca(tokens: string[]): Promise<BibliotecaRespuesta>;
  activarClave(
    codigo: string,
  ): Promise<{ ok: true; token: string; expira: number } | { ok: false; error: string }>;
  descargarConClave(token: string, archivoId: string): Promise<RespDescarga>;
  descargarLibre(archivoId: string): Promise<RespDescarga>;
  archivosLibres(productoId: string): Promise<StoreArchivo[]>;
  enlacesLibres(productoId: string): Promise<StoreEnlaceExterno[]>;
  registrarClickEnlace(productId: string, linkId: string, tokens?: string[]): Promise<{ ok: boolean }>;
  solicitar(d: {
    productoId: string;
    nombre: string;
    contacto: string;
    mensaje: string;
    evidencia: EvidenciaSolicitud[];
    trap: string;
  }): Promise<{ ok: true; duplicada: boolean } | { ok: false; error: string }>;
}

export const apiReal: StoreApi = {
  demo: false,
  catalogo: () => storeCatalogo(),
  biblioteca: (tokens) => storeBiblioteca({ data: { tokens } }),
  activarClave: (codigo) => storeActivarClave({ data: { codigo } }),
  descargarConClave: (token, archivoId) => storeDescargarConClave({ data: { token, archivoId } }),
  descargarLibre: (archivoId) => storeDescargarLibre({ data: { archivoId } }),
  archivosLibres: (productoId) => storeArchivosLibres({ data: { productoId } }),
  enlacesLibres: (productoId) => storeEnlacesLibres({ data: { productId: productoId } }),
  registrarClickEnlace: (productId, linkId, tokens = []) => storeRegistrarClickEnlace({ data: { productId, linkId, tokens } }),
  solicitar: (d) => storeSolicitar({ data: d }),
};

export const StoreApiContext = createContext<StoreApi>(apiReal);
export const useStoreApi = (): StoreApi => useContext(StoreApiContext);
