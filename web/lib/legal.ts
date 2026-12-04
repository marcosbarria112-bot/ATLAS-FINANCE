// Datos del titular que exigen la Ley 24.240 y la Ley 25.326.
// Completar antes de lanzar: mientras haya campos entre corchetes, las páginas legales lo muestran tal cual.
// Todo el contenido legal es un borrador y debe revisarlo un abogado matriculado antes de publicar.
export const TITULAR = {
  nombre: "[Nombre o razón social del titular]",
  cuit: "[CUIT]",
  domicilio: "[Domicilio legal, Argentina]",
  email: "[email de soporte]",
  emailDatos: "[email para datos personales]",
  horarioAtencion: "lunes a viernes hábiles, de 9 a 17 h (8 horas diarias)",
};

export const LEGAL_VIGENCIA = "[fecha de entrada en vigencia]";

export const BORRADOR =
  "Borrador pendiente de revisión por un abogado matriculado. No publicar como versión final sin esa revisión.";

export type TramiteTipo = "arrepentimiento" | "baja";

/** Código de trámite que se informa al consumidor (Disposición 954/2025: dentro de las 24 h, por el mismo medio). */
export function codigoTramite(tipo: TramiteTipo, now: Date = new Date(), rand: () => number = Math.random): string {
  const pref = tipo === "arrepentimiento" ? "ARR" : "BAJ";
  const fecha = now.toISOString().slice(0, 10).replace(/-/g, "");
  const sufijo = Math.floor(rand() * 36 ** 5).toString(36).toUpperCase().padStart(5, "0");
  return `${pref}-${fecha}-${sufijo}`;
}
