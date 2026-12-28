// Publicar en NautiShop desde el panel del club (punto 17 del cliente, 22-dic-2026): reglas que
// comparten el formulario (cliente) y las acciones (servidor). Son las MISMAS reglas que la app
// móvil (`components/embarcacion-form.tsx`, `propiedad-form.tsx`, `campos-dinamicos.tsx` y las
// pantallas `marketplace/*/crear.tsx`): si allá cambian, hay que copiarlas acá.
//
// Va fuera de `src/app/actions/` porque ahí un archivo `'use server'` solo puede exportar
// funciones async, y acá hay constantes, tipos y funciones puras.

import {
  AMENITIES_POR_SUBTIPO,
  BLOQUES_PROPIEDAD,
  CATEGORIAS_EMBARCACION,
  CATEGORIAS_PROPIEDAD,
  EQUIPAMIENTO_POR_SUBTIPO,
  bloquesEmbarcacion,
  camposPapelesEmbarcacion,
  esZonaDelta,
  getCategoriaDeSubtipo,
  papelesPropiedad,
  type BloqueDef,
  type CampoDef,
  type Categoria,
} from './config-publicacion';
import type { TipoPublicacion } from './publicacion';

export type TipoOperacion = 'venta' | 'alquiler' | 'charter' | 'alquiler_temporario';
export type PeriodoAlquiler = 'dia' | 'semana' | 'mes' | 'temporada';
export type Moneda = 'ARS' | 'USD';
export type Condicion = '' | 'nueva' | 'usada';
export type VendedorElegible = 'dueno' | 'broker';
export type ValoresDinamicos = Record<string, unknown>;

export const MONEDAS: { value: Moneda; label: string }[] = [
  { value: 'ARS', label: '$ Pesos' },
  { value: 'USD', label: 'USD Dólares' },
];

export const TIPOS_OPERACION: Record<TipoPublicacion, { value: TipoOperacion; label: string }[]> = {
  embarcacion: [
    { value: 'venta', label: 'Venta' },
    { value: 'alquiler', label: 'Alquiler' },
    { value: 'charter', label: 'Charter / con timonel' },
  ],
  propiedad: [
    { value: 'venta', label: 'Venta' },
    { value: 'alquiler', label: 'Alquiler' },
    { value: 'alquiler_temporario', label: 'Alquiler temporario' },
  ],
};

export const PERIODOS_ALQUILER: { value: PeriodoAlquiler; label: string }[] = [
  { value: 'dia', label: 'Por día' },
  { value: 'semana', label: 'Por semana' },
  { value: 'mes', label: 'Por mes' },
  { value: 'temporada', label: 'Por temporada' },
];

// El chip "Otra" abre un texto libre; se guarda lo que se escribió.
export const ZONAS: Record<TipoPublicacion, string[]> = {
  embarcacion: ['Tigre', 'San Fernando', 'Delta', 'Costa', 'Interior'],
  propiedad: [
    'Tigre',
    'San Fernando',
    'Delta de Tigre',
    'Delta de San Fernando',
    'Escobar',
    'Campana',
    'Zárate',
    'Vicente López',
  ],
};

export const CATEGORIAS: Record<TipoPublicacion, Categoria[]> = {
  embarcacion: CATEGORIAS_EMBARCACION,
  propiedad: CATEGORIAS_PROPIEDAD,
};

export const MAX_IMAGENES_PUBLICACION = 10;
export const MAX_TITULO = 80;
export const MAX_DESCRIPCION = 1500;
const MAX_TEXTO_CAMPO = 300;
const MAX_NUMERO = 1_000_000_000;

/** Lo que el formulario manda al servidor (y lo que se arma al editar una publicación). */
export type PublicacionForm = {
  subtipo: string;
  tipoOperacion: TipoOperacion;
  titulo: string;
  descripcion: string;
  whatsapp: string;
  telefono: string;
  email: string;
  imagenUrls: string[];
  videoUrl: string;
  /** Texto tal como se escribe ("4.500.000"); el servidor lo convierte. */
  precio: string;
  moneda: Moneda;
  precioConvenir: boolean;
  permuta: boolean;
  /** Solo embarcaciones. */
  condicion: Condicion;
  /** Solo propiedades. */
  financiacion: boolean;
  expensas: string;
  periodoAlquiler: PeriodoAlquiler;
  zona: string;
  zonaOtra: string;
  ubicacion: string;
  /** Campos de los bloques del paso "Los detalles" (según el subtipo). */
  din: ValoresDinamicos;
  /** Papeles (o garantía y entrega, en una embarcación nueva). */
  pap: ValoresDinamicos;
  /** Equipamiento (embarcación) o amenities (propiedad). */
  seleccion: string[];
  vendedor: VendedorElegible;
  destacar: boolean;
};

export const FORM_VACIO: PublicacionForm = {
  subtipo: '',
  tipoOperacion: 'venta',
  titulo: '',
  descripcion: '',
  whatsapp: '',
  telefono: '',
  email: '',
  imagenUrls: [],
  videoUrl: '',
  precio: '',
  // Default de la spec: USD en venta, pesos en alquiler (se puede cambiar).
  moneda: 'USD',
  precioConvenir: false,
  permuta: false,
  condicion: '',
  financiacion: false,
  expensas: '',
  periodoAlquiler: 'mes',
  zona: '',
  zonaOtra: '',
  ubicacion: '',
  din: {},
  pap: {},
  seleccion: [],
  vendedor: 'dueno',
  destacar: false,
};

export const esAlquiler = (op: TipoOperacion): boolean => op !== 'venta';

// ── Entrada de números ──────────────────────────────────────────────────────

/** Deja solo dígitos y un separador decimal; ",8" queda "0,8". */
export function limpiarDecimal(texto: string): string {
  let limpio = texto.replace(/[^0-9.,]/g, '');
  const sep = limpio.search(/[.,]/);
  if (sep >= 0) {
    limpio = limpio.slice(0, sep + 1) + limpio.slice(sep + 1).replace(/[.,]/g, '');
  }
  if (/^[.,]/.test(limpio)) limpio = `0${limpio}`;
  return limpio;
}

// Separador de miles sin regex (el clásico con lookahead se marca como inseguro).
function conMiles(entero: string): string {
  let salida = '';
  for (let i = 0; i < entero.length; i++) {
    if (i > 0 && (entero.length - i) % 3 === 0) salida += '.';
    salida += entero[i];
  }
  return salida;
}

/** "4500000" → "4.500.000" (acepta coma decimal). */
export function formatPrecioInput(raw: string): string {
  const limpio = raw.replace(/[^0-9,]/g, '');
  const [ent, ...dec] = limpio.split(',');
  const entFmt = conMiles(ent.replace(/^0+(?=\d)/, ''));
  return dec.length > 0 ? `${entFmt},${dec.join('')}` : entFmt;
}

export function precioANumero(v: string): number {
  return Number(v.replace(/\./g, '').replace(',', '.'));
}

// ── Qué se pide según el tipo ───────────────────────────────────────────────

export function resolverZona(v: { zona: string; zonaOtra: string }): string | null {
  if (v.zona === 'Otra') return v.zonaOtra.trim() || null;
  return v.zona || null;
}

export function campoVisible(
  c: CampoDef,
  valores: ValoresDinamicos,
  operacion?: TipoOperacion,
): boolean {
  if (operacion) {
    if (c.soloVenta && operacion !== 'venta') return false;
    if (c.soloAlquiler && operacion === 'venta') return false;
  }
  if (c.dependeDe && valores[c.dependeDe.key] !== c.dependeDe.value) return false;
  return true;
}

/**
 * Los bloques de campos del paso de detalles. `esAstillero` cambia la ficha de la embarcación:
 * el astillero ofrece el mismo modelo con varias motorizaciones, así que "Potencia" se reemplaza
 * por mínima y máxima (claves `potencia_min_hp` / `potencia_max_hp` en el jsonb `detalles`; la
 * columna `potencia_hp` queda para dueños directos y brokers). Pedido del cliente, 28-dic-2026.
 */
export function bloquesDe(
  tipo: TipoPublicacion,
  f: PublicacionForm,
  esAstillero = false,
): BloqueDef[] {
  if (!f.subtipo) return [];
  if (tipo === 'embarcacion') return bloquesEmbarcacion(f.subtipo, esAstillero);
  const zonaDelta = esZonaDelta(resolverZona(f), f.subtipo);
  return BLOQUES_PROPIEDAD[f.subtipo]?.({ zonaDelta }) ?? [];
}

export function camposPapeles(tipo: TipoPublicacion, f: PublicacionForm): CampoDef[] {
  if (tipo === 'embarcacion') {
    return camposPapelesEmbarcacion({
      tipo_operacion: f.tipoOperacion,
      condicion: f.condicion || null,
    });
  }
  return papelesPropiedad(f.subtipo || null);
}

/** Equipamiento (embarcaciones) o amenities (propiedades) que se ofrecen para el subtipo. */
export function opcionesSeleccion(tipo: TipoPublicacion, subtipo: string): string[] {
  const lista = tipo === 'embarcacion' ? EQUIPAMIENTO_POR_SUBTIPO : AMENITIES_POR_SUBTIPO;
  return lista[subtipo] ?? [];
}

export function subtipoValido(tipo: TipoPublicacion, subtipo: string): boolean {
  return getCategoriaDeSubtipo(CATEGORIAS[tipo], subtipo) !== null;
}

// ── Validación (mismos mensajes que la app) ─────────────────────────────────

// Sin regex (el de la app se marca como inseguro): un solo @ y un punto en el dominio.
function emailValido(email: string): boolean {
  if (/\s/.test(email)) return false;
  const [local, dominio, ...resto] = email.split('@');
  if (resto.length > 0 || !local || !dominio) return false;
  const punto = dominio.indexOf('.');
  return punto > 0 && !dominio.endsWith('.');
}

export function validarPublicacion(tipo: TipoPublicacion, f: PublicacionForm): string | null {
  if (!f.subtipo || !subtipoValido(tipo, f.subtipo)) {
    return tipo === 'embarcacion' ? 'Elegí el tipo de embarcación.' : 'Elegí el tipo de propiedad.';
  }
  if (!TIPOS_OPERACION[tipo].some((o) => o.value === f.tipoOperacion)) {
    return 'Elegí si vendés o alquilás.';
  }
  if (!MONEDAS.some((m) => m.value === f.moneda)) return 'Elegí la moneda.';
  if (!PERIODOS_ALQUILER.some((p) => p.value === f.periodoAlquiler)) return 'Elegí el período.';

  const titulo = f.titulo.trim();
  if (!titulo) return 'Poné un título.';
  if (titulo.length > MAX_TITULO) return `El título no puede pasar de ${MAX_TITULO} caracteres.`;
  if (f.descripcion.length > MAX_DESCRIPCION) {
    return `La descripción no puede pasar de ${MAX_DESCRIPCION} caracteres.`;
  }

  if (!f.precioConvenir) {
    const num = precioANumero(f.precio);
    if (!f.precio.trim() || !Number.isFinite(num) || num <= 0) {
      return 'Ingresá un precio válido (o marcá "Precio a convenir").';
    }
    if (num > MAX_NUMERO * 1000) return 'El precio es demasiado grande.';
  }
  if (tipo === 'propiedad' && f.expensas.trim()) {
    const exp = Number(f.expensas);
    if (!Number.isFinite(exp) || exp < 0 || exp > MAX_NUMERO) return 'Revisá las expensas.';
  }
  if (!resolverZona(f)) return 'Elegí la ubicación.';

  if (!f.whatsapp.trim() && !f.telefono.trim() && !f.email.trim()) {
    return 'Cargá al menos un dato de contacto (WhatsApp, teléfono o email).';
  }
  const dig = f.whatsapp.replace(/\D/g, '');
  if (f.whatsapp.trim() && (dig.length < 10 || dig.length > 13)) {
    return 'Revisá el WhatsApp: número con código de área, ej: 11 5555 5555.';
  }
  if (f.email.trim() && !emailValido(f.email.trim())) {
    return 'Revisá el email: no parece una dirección válida.';
  }
  if (f.videoUrl.trim() && !/^https?:\/\/\S+$/i.test(f.videoUrl.trim())) {
    return 'El link del video tiene que empezar con http:// o https://.';
  }
  if (f.imagenUrls.length > MAX_IMAGENES_PUBLICACION) {
    return `Podés subir hasta ${MAX_IMAGENES_PUBLICACION} fotos.`;
  }
  return null;
}

// ── Serialización: qué va al jsonb y qué a las columnas históricas ──────────

function normalizarValor(c: CampoDef, bruto: unknown): unknown {
  switch (c.kind) {
    case 'number':
    case 'decimal': {
      const texto = typeof bruto === 'string' ? bruto : bruto != null ? String(bruto) : '';
      if (!texto.trim()) return undefined;
      const n = Number(texto.replace(',', '.'));
      if (!Number.isFinite(n) || n < 0 || n > MAX_NUMERO) return undefined;
      return c.kind === 'number' ? Math.trunc(n) : n;
    }
    case 'text': {
      const t = typeof bruto === 'string' ? bruto.trim().slice(0, MAX_TEXTO_CAMPO) : '';
      return t || undefined;
    }
    case 'chips': {
      if (!Array.isArray(bruto)) return undefined;
      const lista = bruto
        .filter((x): x is string => typeof x === 'string')
        .map((x) => x.slice(0, 100))
        .slice(0, 40);
      return lista.length ? lista : undefined;
    }
    case 'bool':
      return bruto === true ? true : undefined;
    case 'select':
      // No se exige que esté en `options`: una publicación vieja puede tener un valor que ya no
      // se ofrece, y al editarla no hay que borrárselo.
      return typeof bruto === 'string' && bruto ? bruto.slice(0, 100) : undefined;
  }
}

export function serializarCampos(
  bloques: BloqueDef[],
  valores: ValoresDinamicos,
  operacion?: TipoOperacion,
): { detalles: Record<string, unknown>; columnas: Record<string, unknown> } {
  const detalles: Record<string, unknown> = {};
  const columnas: Record<string, unknown> = {};
  for (const b of bloques) {
    for (const c of b.campos) {
      if (!campoVisible(c, valores, operacion)) continue;
      const valor = normalizarValor(c, valores[c.key]);
      if (c.col) columnas[c.col] = valor ?? null;
      else if (valor !== undefined) detalles[c.key] = valor;
    }
  }
  return { detalles, columnas };
}

/** Edición: arma los valores de los campos desde una fila (detalles + columnas históricas). */
export function hidratarCampos(
  bloques: BloqueDef[],
  fila: Record<string, unknown>,
  detalles: Record<string, unknown>,
): ValoresDinamicos {
  const valores: ValoresDinamicos = { ...detalles };
  for (const b of bloques) {
    for (const c of b.campos) {
      if (c.col && fila[c.col] != null) {
        const v = fila[c.col];
        valores[c.key] = c.kind === 'number' || c.kind === 'decimal' ? String(v) : v;
      } else if (detalles[c.key] != null && (c.kind === 'number' || c.kind === 'decimal')) {
        valores[c.key] = String(detalles[c.key]);
      }
    }
  }
  return valores;
}

// ── Columnas históricas ─────────────────────────────────────────────────────
// Los campos de la config con `col` van a una columna de la tabla en vez del jsonb. Esta es la
// lista BLANCA de las que se pueden escribir (nombre en la base → propiedad de Drizzle) y si la
// columna es `numeric` (Drizzle la maneja como texto) o entera/texto.

type ColumnaDef = { prop: string; tipo: 'int' | 'numeric' | 'text' };

const COLUMNAS: Record<TipoPublicacion, Record<string, ColumnaDef>> = {
  embarcacion: {
    marca: { prop: 'marca', tipo: 'text' },
    ano: { prop: 'ano', tipo: 'int' },
    eslora_m: { prop: 'esloraM', tipo: 'numeric' },
    manga_m: { prop: 'mangaM', tipo: 'numeric' },
    puntal_m: { prop: 'puntalM', tipo: 'numeric' },
    personas: { prop: 'personas', tipo: 'int' },
    motores: { prop: 'motores', tipo: 'int' },
    potencia_hp: { prop: 'potenciaHp', tipo: 'int' },
    hs_uso: { prop: 'hsUso', tipo: 'int' },
  },
  propiedad: {
    ambientes: { prop: 'ambientes', tipo: 'int' },
    dormitorios: { prop: 'dormitorios', tipo: 'int' },
    banos: { prop: 'banos', tipo: 'int' },
    ano_construccion: { prop: 'anoConstruccion', tipo: 'int' },
    superficie_total: { prop: 'superficieTotal', tipo: 'numeric' },
    superficie_cubierta: { prop: 'superficieCubierta', tipo: 'numeric' },
  },
};

/** Pasa `columnas` (nombre en la base) a las propiedades que espera Drizzle; descarta las no permitidas. */
export function columnasADrizzle(
  tipo: TipoPublicacion,
  columnas: Record<string, unknown>,
): Record<string, string | number | null> {
  const out: Record<string, string | number | null> = {};
  for (const [col, def] of Object.entries(COLUMNAS[tipo])) {
    if (!(col in columnas)) continue;
    const v = columnas[col];
    if (v == null) out[def.prop] = null;
    else if (def.tipo === 'numeric') out[def.prop] = String(v);
    else if (def.tipo === 'text') out[def.prop] = String(v);
    else out[def.prop] = Number(v);
  }
  return out;
}

/** Edición: la fila de Drizzle (camelCase) con las columnas históricas con su nombre de la base. */
export function filaConColumnas(
  tipo: TipoPublicacion,
  fila: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [col, def] of Object.entries(COLUMNAS[tipo])) {
    const v = fila[def.prop];
    // Postgres devuelve los numeric con ceros de más ("7.30"): se muestran como "7.3".
    out[col] = def.tipo === 'numeric' && v != null && Number.isFinite(Number(v)) ? Number(v) : v;
  }
  return out;
}
