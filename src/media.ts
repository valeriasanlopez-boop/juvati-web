// Registro único de imágenes y videos.
//
// Hoy todo se sirve desde URLs remotas temporales. Para pasar a Google Drive con enlace
// abierto, reemplaza cada valor por `driveImage("ID_DEL_ARCHIVO")` / `driveVideo("ID_DEL_ARCHIVO")`
// (el ID es la parte entre /d/ y /view en el enlace de compartir). Ningún componente
// conoce de dónde viene el archivo: todos leen de este módulo.
import type { VideoAsset } from "./types";

const JUVATI_ORIGIN = "https://juvati.odoo.com";

export const driveImage = (fileId: string) =>
  `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;

export const driveVideo = (fileId: string) =>
  `https://drive.google.com/uc?export=download&id=${fileId}`;

/** Foto del producto, tomada del catálogo actual de Juvatí en Odoo. */
export const productImage = (productId: number) =>
  `${JUVATI_ORIGIN}/web/image/product.product/${productId}/image_1024`;

/** Fotografía sin producto (taller, equipo, empaques). Imagen existente del sitio de Juvatí. */
export const siteImages = {
  roses: `${JUVATI_ORIGIN}/web/image/2784-1eb42483/11.png`,
};

// Videos de referencia tomados de earlofeast.com. Son marcadores de posición:
// se sustituyen por los videos de Juvatí cuando existan.
const EOE = "https://www.earlofeast.com/cdn/shop";
const eoeVideo = (hash: string, file: string, thumbVersion: string): VideoAsset => ({
  src: `${EOE}/videos/c/vp/${hash}/${file}?v=0`,
  poster: `${EOE}/files/preview_images/${hash}.thumbnail.0000000000.jpg?v=${thumbVersion}&width=1200`,
});

export const videos = {
  hero: eoeVideo(
    "ecc710c505b248c4b4d9d96c927b23a2",
    "ecc710c505b248c4b4d9d96c927b23a2.HD-1080p-7.2Mbps-93412107.mp4",
    "1788450787",
  ),
  /** Banda de video a mitad de la portada. */
  band: eoeVideo(
    "b6dec10ec0c34b049a827179361ca464",
    "b6dec10ec0c34b049a827179361ca464.HD-1080p-7.2Mbps-25920338.mp4",
    "1710515577",
  ),
};
