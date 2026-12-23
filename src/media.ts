// Registro único de imágenes y videos.
//
// Hoy todo se sirve desde URLs remotas temporales. Para pasar a Google Drive con enlace
// abierto, reemplaza cada valor por `driveImage("ID_DEL_ARCHIVO")` / `driveVideo("ID_DEL_ARCHIVO")`
// (el ID es la parte entre /d/ y /view en el enlace de compartir). Ningún componente
// conoce de dónde viene el archivo: todos leen de este módulo.
import type { VideoAsset } from "./types";

/** Sitio anterior (Odoo). Ya no se usa como fuente: las imágenes viven en /media. */
const LEGACY_ORIGIN = "https://juvati.odoo.com";

export const driveImage = (fileId: string) =>
  `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;

export const driveVideo = (fileId: string) =>
  `https://drive.google.com/uc?export=download&id=${fileId}`;

/** Foto del producto, guardada en public/media/productos (copiada del catálogo anterior de Odoo). */
export const productImage = (productId: number) => `/media/productos/${productId}.webp`;

/**
 * Las imágenes que la API guardó con la dirección del sitio anterior se sirven desde /media.
 * Cualquier otra dirección (Google Drive, etc.) se deja igual.
 */
export const localizeImage = (url: string): string => {
  const match = url.startsWith(LEGACY_ORIGIN) ? url.match(/product\.product\/(\d+)\/image_/) : null;
  return match ? productImage(Number(match[1])) : url;
};

/** Fotografía sin producto (taller, equipo, empaques). Archivos guardados en public/media. */
export const siteImages = {
  /** Valeria, fundadora de Juvatí. */
  valeria: "/media/valeria.webp",
  /**
   * Valeria armando una pieza en su mesa de trabajo. Es la foto original que el sitio de Odoo trae
   * dentro de un SVG con forma de hoja; se extrajo sin el recorte y vive en public/media.
   */
  working: "/media/taller-valeria.webp",
  /** Mesa de trabajo vista desde arriba. */
  workbench: "/media/mesa-de-trabajo.webp",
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
