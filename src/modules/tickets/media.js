/**
 * Utilidades de medios compartidas por los chats del sistema.
 *
 * Los adjuntos aceptan cualquier formato y viven en Google Drive; la API
 * entrega `url` (firmada) y `download_url`. El tipo se deduce del nombre o del
 * mime cuando el backend lo informa, para decidir si conviene una vista previa
 * incrustada o una tarjeta de archivo.
 */

export const EXTENSIONES_IMAGEN = [
  "jpg",
  "jpeg",
  "jfif",
  "png",
  "webp",
  "gif",
  "bmp",
  "avif",
  "heic",
  "heif",
  "tif",
  "tiff",
];

export const EXTENSIONES_VIDEO = [
  "mp4",
  "m4v",
  "mov",
  "webm",
  "ogv",
  "avi",
  "mkv",
  "wmv",
  "flv",
  "3gp",
  "mpeg",
  "mpg",
];

export const EXTENSIONES_AUDIO = [
  "mp3",
  "wav",
  "ogg",
  "oga",
  "m4a",
  "aac",
  "flac",
  "wma",
  "opus",
  "amr",
];

export const EXTENSIONES_DOCUMENTO = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "csv",
  "txt",
  "rtf",
  "odt",
  "ods",
];

export const EXTENSIONES_COMPRIMIDO = ["zip", "rar", "7z", "tar", "gz", "bz2"];

export const nombreDeArchivo = (archivo) =>
  String(
    archivo?.nombre_archivo ||
      archivo?.nombre ||
      archivo?.archivo ||
      archivo?.file_name ||
      archivo?.name ||
      archivo?.ruta ||
      "",
  );

export const extensionDeArchivo = (archivo) => {
  const nombre = nombreDeArchivo(archivo);
  const partes = nombre.split(".");

  return partes.length > 1 ? partes.pop().toLowerCase() : "";
};

const mimeDeArchivo = (archivo) =>
  String(archivo?.mime_type || archivo?.mime || archivo?.type || "").toLowerCase();

/**
 * Devuelve "imagen" | "video" | "audio" | "pdf" | "documento" | "comprimido"
 * | "archivo".
 */
export const tipoDeMedia = (archivo) => {
  const mime = mimeDeArchivo(archivo);
  const extension = extensionDeArchivo(archivo);

  if (mime.startsWith("image/")) return "imagen";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime === "application/pdf") return "pdf";

  if (EXTENSIONES_IMAGEN.includes(extension)) return "imagen";
  if (EXTENSIONES_VIDEO.includes(extension)) return "video";
  if (EXTENSIONES_AUDIO.includes(extension)) return "audio";
  if (extension === "pdf") return "pdf";
  if (EXTENSIONES_DOCUMENTO.includes(extension)) return "documento";
  if (EXTENSIONES_COMPRIMIDO.includes(extension)) return "comprimido";

  return "archivo";
};

/**
 * Tipos que el visor puede mostrar incrustados sin descargar el archivo.
 */
export const esTipoPrevisualizable = (tipo) =>
  ["imagen", "video", "audio", "pdf"].includes(tipo);

export const formatoPeso = (bytes) => {
  const valor = Number(bytes);

  if (!valor || Number.isNaN(valor)) return "";

  const kb = valor / 1024;

  if (kb < 1024) {
    return `${Math.max(1, Math.round(kb))} KB`;
  }

  return `${(kb / 1024).toFixed(1)} MB`;
};

/**
 * Límite por archivo en el cliente. 0 = sin límite, que es el valor actual:
 * los medios se transmiten a Google Drive y el disco del VPS no crece. El
 * techo real lo ponen PHP (`upload_max_filesize`) y Nginx.
 */
export const MAX_ARCHIVO_MB = 0;

export const MAX_ARCHIVOS_POR_MENSAJE = 10;

/**
 * true sólo cuando hay un límite configurado y el archivo lo supera.
 */
export const excedeLimite = (archivo) => {
  if (!MAX_ARCHIVO_MB || MAX_ARCHIVO_MB <= 0) return false;

  return Number(archivo?.size || 0) > MAX_ARCHIVO_MB * 1024 * 1024;
};