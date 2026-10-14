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
  /** Valeria, fundadora de Juvatí. Foto de https://juvati.odoo.com/nosotros */
  valeria: `${JUVATI_ORIGIN}/web/image/2737-484d1628/WhatsApp%20Image%202026-07-11%20at%2010.53.57%20PM.webp`,
  /**
   * Valeria armando una pieza en su mesa de trabajo. Es la foto original que el sitio de Odoo trae
   * dentro de un SVG con forma de hoja; se extrajo sin el recorte y vive en public/media.
   */
  working: "/media/taller-valeria.webp",
  /** Mesa de trabajo vista desde arriba. */
  workbench: `${JUVATI_ORIGIN}/web/image/2739-6c454900/WhatsApp%20Image%202026-07-11%20at%2011.15.35%20PM.webp`,
};

/** Video de YouTube de la página Nosotros: silenciado, en bucle y sin controles, como en el sitio actual. */
export const youtubeEmbed = (videoId: string) =>
  `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=0&rel=0&playsinline=1`;

export const aboutVideoId = "Q2n9qluVi7Q";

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
