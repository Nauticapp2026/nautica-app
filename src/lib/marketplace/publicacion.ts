/**
 * Vocabulario y helpers de las publicaciones del marketplace.
 *
 * Las publicaciones las carga la app móvil; el admin solo las lee (moderación
 * y la página pública que alimenta el botón Compartir). El vocabulario de
 * categorías y subtipos es de la app: estos mapas son una copia de
 * `lib/marketplace-config.ts` del repo mobile, al 2026-12-17. Si allá agregan
 * un subtipo, acá aparece como su identificador crudo hasta que se copie —
 * nunca rompe, solo se ve feo.
 *
 * El punto delicado es que conviven DOS formas de decir qué es una
 * publicación:
 *
 * - Las viejas (todas las que hay hoy en producción) traen el enum
 *   `tipo_embarcacion` / `tipo_propiedad` y `categoria` en null.
 * - Las nuevas (mig mobile 0046) dejan el enum en null y traen
 *   `categoria` + `subtipo`.
 *
 * Por eso nada lee el enum directo: todo pasa por `etiquetaDeTipo()`.
 */

export const TIPOS_PUBLICACION = ['embarcacion', 'propiedad'] as const;
export type TipoPublicacion = (typeof TIPOS_PUBLICACION)[number];

export function esTipoPublicacion(v: string): v is TipoPublicacion {
  return (TIPOS_PUBLICACION as readonly string[]).includes(v);
}

// ─── Vocabulario (copiado del repo mobile) ───────────────────────────────────

const CATEGORIAS_EMBARCACION: Record<string, string> = {
  motor: 'Lanchas y cruceros a motor',
  vela: 'A vela',
  semirrigidos: 'Semirrígidos y gomones',
  motos: 'Motos de agua',
  botes: 'Botes, kayaks y tablas',
  delta: 'Casillas y embarcaciones del Delta',
  motores_trailers: 'Motores y trailers',
};

const CATEGORIAS_PROPIEDAD: Record<string, string> = {
  casas: 'Casas',
  deptos: 'Departamentos y PH',
  terrenos: 'Terrenos y lotes',
  quintas: 'Quintas y chacras',
  galpones: 'Depósitos, galpones y locales',
  turismo: 'Turismo y gastronomía',
};

const SUBTIPOS_EMBARCACION: Record<string, string> = {
  lancha: 'Lancha abierta',
  day_cruiser: 'Day cruiser',
  crucero: 'Crucero',
  yate: 'Yate',
  pesquera: 'Pesquero o de pesca deportiva',
  velero: 'Velero',
  catamaran_vela: 'Catamarán a vela',
  vela_deportiva: 'Deportivo o regata',
  semirrigido: 'Semirrígido',
  gomon: 'Gomón',
  moto_agua: 'Moto de agua / Jet ski',
  bote: 'Bote o canoa',
  kayak: 'Kayak',
  paddle: 'Tabla de paddle',
  casilla_flotante: 'Casilla flotante',
  pasajeros: 'Lancha colectivo o de pasajeros',
  motor_fb: 'Motor fuera de borda',
  trailer: 'Trailer',
  accesorios: 'Otros accesorios',
};

const SUBTIPOS_PROPIEDAD: Record<string, string> = {
  casa_isla: 'Casa de isla (Delta)',
  casa_ribera: 'Casa en ribera o costa',
  casa_barrio_nautico: 'Casa en barrio náutico o privado',
  casa_barrio_cerrado: 'Casa en barrio cerrado',
  depto_nautico: 'Departamento en complejo náutico',
  depto_ph: 'Departamento o PH',
  terreno_isla: 'Terreno en isla',
  lote_barrio_nautico: 'Lote en barrio náutico o privado',
  lote_barrio_cerrado: 'Lote en barrio cerrado',
  terreno_ribera: 'Terreno en ribera o costa',
  isla_fraccion: 'Isla o fracción grande',
  quinta: 'Quinta',
  chacra_campo: 'Chacra o campo',
  galpon_nave: 'Galpón o nave',
  deposito_guarderia: 'Depósito o guardería cubierta',
  astillero_taller: 'Astillero o taller náutico',
  local_comercial: 'Local comercial',
  hosteria_cabanas: 'Hostería, posada o cabañas',
  camping_complejo: 'Camping o complejo recreativo',
  restaurante_parador: 'Restaurante, parador o buffet',
};

/**
 * Enum histórico → subtipo nuevo. Copiado de `SUBTIPO_DESDE_TIPO_*` del repo
 * mobile, con sus rarezas: el label de 'yate' siempre fue "Crucero", y
 * 'terreno_vacio' no tiene equivalente nuevo (cae al final en su propio
 * label).
 */
const SUBTIPO_DESDE_TIPO_EMBARCACION: Record<string, string> = {
  lancha: 'lancha',
  day_cruiser: 'day_cruiser',
  yate: 'crucero',
  velero: 'velero',
  semirrigido: 'semirrigido',
  jet_ski: 'moto_agua',
  moto_agua: 'moto_agua',
};

const SUBTIPO_DESDE_TIPO_PROPIEDAD: Record<string, string> = {
  casa_isla: 'casa_isla',
  casa_muelle: 'casa_ribera',
  casa_amarra: 'casa_barrio_nautico',
  terreno_muelle: 'terreno_ribera',
};

/** Último recurso para un enum viejo sin subtipo nuevo equivalente. */
const LABEL_TIPO_VIEJO: Record<string, string> = {
  terreno_vacio: 'Terreno',
  jet_ski: 'Moto de agua',
};

export const OPERACION_LABELS: Record<string, string> = {
  venta: 'Venta',
  alquiler: 'Alquiler',
  charter: 'Charter',
  alquiler_temporario: 'Alquiler temporario',
};

/** Motivos de denuncia (mig mobile 0046). */
export const MOTIVO_REPORTE_LABELS: Record<string, string> = {
  datos_falsos: 'Datos falsos',
  duplicada: 'Publicación duplicada',
  estafa: 'Posible estafa',
  otro: 'Otro',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

type FilaTipable = {
  categoria?: string | null;
  subtipo?: string | null;
  tipoEmbarcacion?: string | null;
  tipoPropiedad?: string | null;
};

/**
 * Qué es esta publicación, en palabras. Sirve para los dos formatos: usa
 * `subtipo` si está, y si no traduce el enum viejo. Devuelve el identificador
 * crudo antes que nada si no conoce la etiqueta, para que una publicación
 * nunca quede sin texto.
 */
export function etiquetaDeTipo(tipo: TipoPublicacion, fila: FilaTipable): string {
  const subtipos = tipo === 'embarcacion' ? SUBTIPOS_EMBARCACION : SUBTIPOS_PROPIEDAD;
  const categorias = tipo === 'embarcacion' ? CATEGORIAS_EMBARCACION : CATEGORIAS_PROPIEDAD;
  const viejo = tipo === 'embarcacion' ? fila.tipoEmbarcacion : fila.tipoPropiedad;
  const desdeViejo =
    tipo === 'embarcacion' ? SUBTIPO_DESDE_TIPO_EMBARCACION : SUBTIPO_DESDE_TIPO_PROPIEDAD;

  const subtipo = fila.subtipo ?? (viejo ? (desdeViejo[viejo] ?? null) : null);
  if (subtipo && subtipos[subtipo]) return subtipos[subtipo];
  if (viejo && LABEL_TIPO_VIEJO[viejo]) return LABEL_TIPO_VIEJO[viejo];
  if (fila.categoria && categorias[fila.categoria]) return categorias[fila.categoria];
  return subtipo ?? viejo ?? (tipo === 'embarcacion' ? 'Embarcación' : 'Propiedad');
}

/** Una publicación vencida deja de ser pública aunque siga en 'activa'. */
export function estaVencida(venceEl: Date | null): boolean {
  return venceEl !== null && venceEl.getTime() < Date.now();
}

/**
 * Precio para mostrar. `precio` llega como string (numeric de Postgres), así
 * que se parsea acá y no en cada pantalla.
 */
export function formatPrecio(opts: {
  precio: string | null;
  moneda: string | null;
  precioConvenir: boolean;
  periodoAlquiler: string | null;
}): string {
  if (opts.precioConvenir) return 'A convenir';
  const n = Number(opts.precio);
  if (!Number.isFinite(n) || n <= 0) return 'A convenir';
  const moneda = opts.moneda === 'USD' ? 'US$' : '$';
  const monto = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(n);
  const periodo = opts.periodoAlquiler ? ` / ${opts.periodoAlquiler}` : '';
  return `${moneda} ${monto}${periodo}`;
}

// ─── Vendedor, astilleros y links (mig mobile 0048) ─────────────────────────

export type VendedorTipo = 'dueno' | 'astillero' | 'broker';

export const VENDEDOR_LABELS: Record<VendedorTipo, string> = {
  dueno: 'Dueño directo',
  astillero: 'Astillero',
  broker: 'Broker',
};

/**
 * Etiqueta del vendedor para mostrar, o null si es dueño directo (ahí no se
 * muestra nada: es lo normal). Una fila con un valor que no conocemos tampoco
 * muestra nada antes que inventar un texto.
 */
export function etiquetaVendedor(tipo: string | null | undefined): string | null {
  if (tipo === 'astillero' || tipo === 'broker') return VENDEDOR_LABELS[tipo];
  return null;
}

/**
 * Embarcación nueva en venta: no tiene papeles todavía, así que en su lugar
 * se declaran garantía y plazo de entrega (claves `garantia` y `plazo_entrega`
 * del jsonb `papeles`). Misma regla que `esEmbarcacionNueva` de la mobile.
 */
export function esEmbarcacionNueva(fila: {
  tipoOperacion: string | null;
  condicion: string | null;
}): boolean {
  return fila.tipoOperacion === 'venta' && fila.condicion === 'nueva';
}

/** Etiquetas de las categorías del directorio de servicios (copia de la mobile). */
export const CATEGORIAS_SERVICIO: Record<string, string> = {
  servicios_tecnicos: 'Servicios técnicos',
  varaderos: 'Varaderos',
  astilleros: 'Astilleros',
  combustible: 'Combustible',
  asistencia_mecanica: 'Asistencia mecánica',
  gestorias: 'Gestorías',
  alfombras: 'Alfombras',
  carpinteria: 'Carpintería',
  electricidad: 'Electricidad',
  graficas: 'Gráficas',
  loneria: 'Lonería',
  pintura: 'Pintura',
  plasticos: 'Plásticos',
  tapiceria: 'Tapicería',
};

export function etiquetaCategoriaServicio(categoria: string): string {
  return CATEGORIAS_SERVICIO[categoria] ?? categoria;
}

/** Carpetas del perfil de un astillero, según el subtipo de la embarcación. */
export const CARPETAS_ASTILLERO = ['embarcaciones', 'motores', 'trailers', 'accesorios'] as const;
export type CarpetaAstillero = (typeof CARPETAS_ASTILLERO)[number];

export const CARPETA_LABELS: Record<CarpetaAstillero, string> = {
  embarcaciones: 'Embarcaciones',
  motores: 'Motores',
  trailers: 'Trailers',
  accesorios: 'Accesorios',
};

export function carpetaDeEmbarcacion(subtipo: string | null): CarpetaAstillero {
  if (subtipo === 'motor_fb') return 'motores';
  if (subtipo === 'trailer') return 'trailers';
  if (subtipo === 'accesorios') return 'accesorios';
  return 'embarcaciones';
}

/** Mismo criterio que la mobile (`normalizeForWhatsApp`): solo dígitos, y a un
 *  número argentino sin código de país (10 u 11 dígitos) se le antepone 54. */
export function normalizarWhatsApp(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10 || digits.length === 11) digits = `54${digits}`;
  return digits;
}

export function urlPublicacion(tipo: TipoPublicacion, id: string, base: string): string {
  return `${base}/publicacion/${tipo}/${id}`;
}

export function urlNegocio(id: string, base: string): string {
  return `${base}/negocio/${id}`;
}

/** Link "Cómo llegar" de Google Maps para una dirección o zona escrita a mano. */
export function urlComoLlegar(ubicacion: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ubicacion)}`;
}

/** Link de WhatsApp con el texto ya escrito. */
export function urlWhatsApp(numero: string, texto: string): string {
  return `https://wa.me/${normalizarWhatsApp(numero)}?text=${encodeURIComponent(texto)}`;
}

/** Texto exacto pedido por el cliente para consultar por una publicación. */
export function mensajeWhatsAppPublicacion(titulo: string, link: string): string {
  return `Hola! Vi tu publicación ${titulo} en NautiShop y quería consultarte. ${link}`;
}

/**
 * Texto para consultar a un negocio del directorio. Misma lógica que la
 * mobile (`mensajeWhatsAppNegocio`): si el negocio tiene empresa distinta del
 * nombre, se consulta "por" el nombre del servicio; los astilleros cargan un
 * solo nombre, así que ahí no hay motivo y el mensaje es una consulta general.
 * `consulta` fuerza el motivo (ej. el título de una embarcación).
 */
export function mensajeWhatsAppNegocio(
  negocio: { nombreServicio: string; proveedorEmpresa: string },
  link: string,
  consulta?: string | null,
): string {
  const nombre = negocio.nombreServicio.trim();
  const empresa = negocio.proveedorEmpresa.trim();
  const motivo = consulta?.trim() || (empresa && empresa !== nombre ? nombre : null);
  const base = motivo
    ? `Hola ${empresa || nombre}! Los vi en NauticApp y quería consultarles por ${motivo}.`
    : `Hola ${nombre}! Los vi en NauticApp y quería hacerles una consulta.`;
  return `${base} ${link}`;
}

/**
 * Las fotos que se subieron desde iPhone antes del 22-dic-2026 quedaron en HEIC, un formato que
 * Chrome, Android y la vista previa de WhatsApp no muestran. En las páginas públicas se
 * saltean (queda el fondo sin foto, sin imagen rota) hasta que el dueño la vuelva a subir desde
 * la app. No se convierte ni se toca nada en Storage.
 */
export function esFotoMostrable(url: string): boolean {
  const sinQuery = url.trim().split('?')[0].toLowerCase();
  return !sinQuery.endsWith('.heic') && !sinQuery.endsWith('.heif');
}

export function fotosMostrables(urls: string[] | null | undefined): string[] {
  return (urls ?? []).filter(esFotoMostrable);
}
