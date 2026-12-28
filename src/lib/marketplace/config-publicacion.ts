// COPIA de lib/marketplace-config.ts de la app móvil (repo nautica-app-mobile), recopiada el
// 28-dic-2026 (tanda del cliente: "Fibra (PRFV)", Bimini y equipamiento nuevo, campos sin textos
// de ejemplo, potencia en rango para astilleros) para que el panel web publique con las mismas
// categorías, campos y papeles.
// La FUENTE DE VERDAD es la app: si allá se agrega o renombra un subtipo o un campo, hay que copiar
// el archivo de nuevo acá (no editarlo a mano) y avisar si cambia el formato de lo que se guarda.
// Es solo datos y funciones puras (sin imports): sirve igual en el cliente y en el servidor.

// Configuración de la publicación del marketplace (tanda grande de la spec de
// Marco, 17-dic-2026). Acá viven las categorías y subtipos de dos niveles, los
// bloques de campos del paso 4, el equipamiento/amenities por subtipo y el
// checklist de papeles. Las pantallas se arman a partir de esto: agregar o
// renombrar un subtipo o un campo no toca código de pantalla.
//
// OJO: el panel web publica en NautiShop con una COPIA de este archivo
// (nautica-app → src/lib/marketplace/config-publicacion.ts). Si se cambia un
// tipo, un campo o un papel acá, avisar a la web para que lo vuelva a copiar:
// si no, el formulario web y la app quedan desparejos.
//
// Los campos nuevos se guardan en el jsonb `detalles` (clave = CampoDef.key),
// salvo los que tienen `col`, que siguen yendo a la columna histórica de la
// tabla (eslora_m, dormitorios, …) para que tarjetas y filas viejas convivan.

export type CampoKind = 'number' | 'decimal' | 'text' | 'select' | 'chips' | 'bool';

export interface CampoDef {
  key: string;
  label: string;
  kind: CampoKind;
  options?: string[]; // para select (elige una) y chips (varias)
  placeholder?: string;
  col?: string; // si el valor va a una columna histórica en vez de `detalles`
  soloVenta?: boolean;
  soloAlquiler?: boolean;
  dependeDe?: { key: string; value: string }; // se muestra solo si detalles[key] === value
}

export interface BloqueDef {
  titulo: string;
  campos: CampoDef[];
}

export interface Subtipo {
  value: string;
  label: string;
}

export interface Categoria {
  key: string;
  label: string;
  subtipos: Subtipo[];
}

// ─────────────────────────────────────────────────────────────────────────────
// EMBARCACIONES
// ─────────────────────────────────────────────────────────────────────────────

export const CATEGORIAS_EMBARCACION: Categoria[] = [
  {
    key: 'motor',
    label: 'Lanchas y cruceros a motor',
    subtipos: [
      { value: 'lancha', label: 'Lancha abierta' },
      { value: 'day_cruiser', label: 'Day cruiser' },
      { value: 'crucero', label: 'Crucero' },
      { value: 'yate', label: 'Yate' },
      { value: 'pesquera', label: 'Pesquero o de pesca deportiva' },
    ],
  },
  {
    key: 'vela',
    label: 'A vela',
    subtipos: [
      { value: 'velero', label: 'Velero' },
      { value: 'catamaran_vela', label: 'Catamarán a vela' },
      { value: 'vela_deportiva', label: 'Deportivo o regata' },
    ],
  },
  {
    key: 'semirrigidos',
    label: 'Semirrígidos y gomones',
    subtipos: [
      { value: 'semirrigido', label: 'Semirrígido' },
      { value: 'gomon', label: 'Gomón' },
    ],
  },
  {
    key: 'motos',
    label: 'Motos de agua',
    subtipos: [{ value: 'moto_agua', label: 'Moto de agua / Jet ski' }],
  },
  {
    key: 'botes',
    label: 'Botes, kayaks y tablas',
    subtipos: [
      { value: 'bote', label: 'Bote o canoa' },
      { value: 'kayak', label: 'Kayak' },
      { value: 'paddle', label: 'Tabla de paddle' },
    ],
  },
  {
    key: 'delta',
    label: 'Casillas y embarcaciones del Delta',
    subtipos: [
      { value: 'casilla_flotante', label: 'Casilla flotante' },
      { value: 'pasajeros', label: 'Lancha colectivo o de pasajeros' },
    ],
  },
  {
    key: 'motores_trailers',
    label: 'Motores y trailers',
    subtipos: [
      { value: 'motor_fb', label: 'Motor fuera de borda' },
      { value: 'trailer', label: 'Trailer' },
      { value: 'accesorios', label: 'Otros accesorios' },
    ],
  },
];

// Material del casco: las opciones dependen del tipo (un day cruiser no es de
// PVC ni Hypalon; un gomón no es de acero). Las publicaciones viejas pueden
// tener guardado un valor que ya no se ofrece para su tipo: se sigue mostrando.
// "Fibra (PRFV)" (pedido del cliente, 28-dic): las filas viejas dicen "Fibra" a
// secas — normalizarMaterialFibra() las mapea al editar.
const CASCO_RIGIDO = ['Fibra (PRFV)', 'Aluminio', 'Madera'];
const CASCO_GRANDE = ['Fibra (PRFV)', 'Aluminio', 'Madera', 'Acero'];
const CASCO_SEMIRRIGIDO = ['Fibra (PRFV)', 'Aluminio', 'PVC o Hypalon'];
const CASCO_GOMON = ['PVC', 'Hypalon'];

// Sin textos de ejemplo en los campos (pedido del cliente, 28-dic): el label ya
// dice qué va; el placeholder queda vacío salvo que sea una indicación real.

// Bloques base (A–E). F (papeles) tiene su propia estructura más abajo.
// `materiales`: opciones de material del casco; null = el tipo no lo pide.
const EMB_A = (opciones?: { sinPuntal?: boolean; materiales?: string[] | null }): BloqueDef => ({
  titulo: 'La embarcación',
  campos: [
    { key: 'marca', label: 'Marca', kind: 'text', col: 'marca' },
    { key: 'modelo', label: 'Modelo', kind: 'text' },
    { key: 'ano', label: 'Año', kind: 'number', col: 'ano' },
    ...(opciones?.materiales === null
      ? []
      : [
          {
            key: 'material_casco',
            label: 'Material del casco',
            kind: 'select',
            options: opciones?.materiales ?? CASCO_RIGIDO,
          } as CampoDef,
        ]),
    { key: 'eslora_m', label: 'Eslora (m)', kind: 'decimal', col: 'eslora_m' },
    { key: 'manga_m', label: 'Manga (m)', kind: 'decimal', col: 'manga_m' },
    ...(opciones?.sinPuntal
      ? []
      : [{ key: 'puntal_m', label: 'Puntal (m)', kind: 'decimal', col: 'puntal_m' } as CampoDef]),
    { key: 'calado_m', label: 'Calado (m)', kind: 'decimal' },
    { key: 'personas', label: 'Capacidad de personas', kind: 'number', col: 'personas' },
  ],
});

const EMB_B = (opciones?: { auxiliar?: boolean; cilindrada?: boolean }): BloqueDef => ({
  titulo: opciones?.auxiliar ? 'Motor auxiliar' : 'El motor',
  campos: [
    { key: 'motores', label: 'Cantidad de motores', kind: 'number', col: 'motores' },
    { key: 'motor_marca', label: 'Marca del motor', kind: 'text' },
    { key: 'motor_modelo', label: 'Modelo del motor', kind: 'text' },
    ...(opciones?.cilindrada
      ? [{ key: 'cilindrada_cc', label: 'Cilindrada (cc)', kind: 'number' } as CampoDef]
      : []),
    { key: 'potencia_hp', label: 'Potencia por motor (HP)', kind: 'number', col: 'potencia_hp' },
    {
      key: 'motor_tipo',
      label: 'Tipo de motor',
      kind: 'select',
      options: ['Fuera de borda', 'Interior', 'Interior con cola', 'Eléctrico'],
    },
    {
      key: 'motor_ciclo',
      label: 'Ciclo',
      kind: 'select',
      options: ['2 tiempos', '4 tiempos', 'Diésel'],
    },
    { key: 'motor_ano', label: 'Año del motor', kind: 'number' },
    { key: 'hs_uso', label: 'Horas de uso', kind: 'number', col: 'hs_uso' },
  ],
});

const EMB_C: BloqueDef = {
  titulo: 'Combustible y agua',
  campos: [
    {
      key: 'combustible_tipo',
      label: 'Tipo de combustible',
      kind: 'select',
      options: ['Nafta', 'Diésel', 'Eléctrico'],
    },
    { key: 'combustible_litros', label: 'Capacidad (L)', kind: 'number' },
    { key: 'agua_potable_litros', label: 'Agua potable (L)', kind: 'number' },
  ],
};

const EMB_D: BloqueDef = {
  titulo: 'Aparejo',
  campos: [
    {
      key: 'aparejo',
      label: 'Tipo de aparejo',
      kind: 'select',
      options: ['Sloop', 'Cutter', 'Ketch'],
    },
    { key: 'velas_cantidad', label: 'Cantidad de velas', kind: 'number' },
    { key: 'velas_estado', label: 'Estado de las velas', kind: 'text' },
  ],
};

const EMB_E: BloqueDef = {
  titulo: 'Alojamiento',
  campos: [
    { key: 'camarotes', label: 'Camarotes', kind: 'number' },
    { key: 'camas', label: 'Camas', kind: 'number' },
    { key: 'banos', label: 'Baños', kind: 'number' },
  ],
};

const bloqueExtra = (titulo: string, campos: CampoDef[]): BloqueDef => ({ titulo, campos });

// Bloques del paso 4 por subtipo. El equipamiento (G) y los papeles (F) van aparte.
export const BLOQUES_EMBARCACION: Record<string, BloqueDef[]> = {
  lancha: [EMB_A({ materiales: CASCO_RIGIDO }), EMB_B(), EMB_C],
  day_cruiser: [
    EMB_A({ materiales: CASCO_RIGIDO }),
    EMB_B(),
    EMB_C,
    EMB_E,
    bloqueExtra('Datos del day cruiser', [{ key: 'cabina', label: 'Cabina', kind: 'bool' }]),
  ],
  crucero: [
    EMB_A({ materiales: CASCO_GRANDE }),
    EMB_B(),
    EMB_C,
    EMB_E,
    bloqueExtra('Datos del crucero', [
      { key: 'generador', label: 'Generador', kind: 'bool' },
      { key: 'flybridge', label: 'Flybridge', kind: 'bool' },
    ]),
  ],
  yate: [
    EMB_A({ materiales: CASCO_GRANDE }),
    EMB_B(),
    EMB_C,
    EMB_E,
    bloqueExtra('Datos del yate', [
      { key: 'generador', label: 'Generador', kind: 'bool' },
      { key: 'flybridge', label: 'Flybridge', kind: 'bool' },
      { key: 'tripulacion_incluida', label: 'Tripulación incluida', kind: 'bool' },
      { key: 'estabilizadores', label: 'Estabilizadores', kind: 'bool' },
      { key: 'garaje_tender', label: 'Garaje de tender', kind: 'bool' },
    ]),
  ],
  pesquera: [
    EMB_A({ materiales: CASCO_RIGIDO }),
    EMB_B(),
    EMB_C,
    bloqueExtra('Datos de pesca', [
      { key: 'caneros', label: 'Cantidad de cañeros', kind: 'number' },
      { key: 'vivero', label: 'Vivero', kind: 'bool' },
      { key: 'bodega', label: 'Bodega', kind: 'bool' },
    ]),
  ],
  velero: [
    EMB_A({ materiales: CASCO_GRANDE }),
    EMB_B({ auxiliar: true }),
    EMB_C,
    EMB_D,
    EMB_E,
    bloqueExtra('Datos del velero', [
      { key: 'quilla', label: 'Quilla', kind: 'select', options: ['Fija', 'Retráctil'] },
    ]),
  ],
  catamaran_vela: [
    EMB_A({ materiales: CASCO_GRANDE }),
    EMB_B({ auxiliar: true }),
    EMB_C,
    EMB_D,
    EMB_E,
    bloqueExtra('Datos del catamarán', [
      { key: 'manga_total', label: 'Manga total (m)', kind: 'decimal' },
    ]),
  ],
  vela_deportiva: [
    EMB_A({ materiales: CASCO_RIGIDO }),
    EMB_D,
    bloqueExtra('Datos del deportivo', [
      { key: 'clase', label: 'Clase', kind: 'text' },
      { key: 'tripulantes', label: 'Cantidad de tripulantes', kind: 'number' },
    ]),
  ],
  semirrigido: [
    EMB_A({ materiales: CASCO_SEMIRRIGIDO }),
    EMB_B(),
    EMB_C,
    bloqueExtra('Datos del semirrígido', [
      { key: 'fondo_rigido', label: 'Fondo rígido', kind: 'bool' },
      { key: 'camaras', label: 'Cantidad de cámaras', kind: 'number' },
    ]),
  ],
  gomon: [
    EMB_A({ materiales: CASCO_GOMON }),
    EMB_B(),
    bloqueExtra('Datos del gomón', [
      { key: 'piso', label: 'Piso', kind: 'select', options: ['Inflable', 'Rígido'] },
      { key: 'camaras', label: 'Cantidad de cámaras', kind: 'number' },
    ]),
  ],
  moto_agua: [
    EMB_A({ sinPuntal: true, materiales: null }),
    EMB_B({ cilindrada: true }),
    bloqueExtra('Datos de la moto de agua', [
      { key: 'plazas', label: 'Plazas', kind: 'number' },
      { key: 'sobrealimentada', label: 'Sobrealimentada', kind: 'bool' },
    ]),
  ],
  bote: [
    EMB_A({ materiales: null }),
    EMB_B(),
    bloqueExtra('Datos del bote', [
      {
        key: 'material',
        label: 'Material',
        kind: 'select',
        options: ['Aluminio', 'Fibra (PRFV)', 'Madera'],
      },
    ]),
  ],
  kayak: [
    bloqueExtra('Datos del kayak', [
      { key: 'eslora_m', label: 'Largo (m)', kind: 'decimal', col: 'eslora_m' },
      { key: 'material', label: 'Material', kind: 'text' },
      {
        key: 'plazas_kayak',
        label: 'Individual o doble',
        kind: 'select',
        options: ['Individual', 'Doble'],
      },
      { key: 'uso', label: 'Uso', kind: 'select', options: ['Río', 'Mar', 'Pesca', 'Travesía'] },
      { key: 'con_timon', label: 'Con timón', kind: 'bool' },
    ]),
  ],
  paddle: [
    bloqueExtra('Datos de la tabla', [
      { key: 'eslora_m', label: 'Largo (m)', kind: 'decimal', col: 'eslora_m' },
      { key: 'ancho_cm', label: 'Ancho (cm)', kind: 'number' },
      { key: 'espesor_cm', label: 'Espesor (cm)', kind: 'number' },
      {
        key: 'construccion',
        label: 'Inflable o rígida',
        kind: 'select',
        options: ['Inflable', 'Rígida'],
      },
      { key: 'volumen_litros', label: 'Volumen (L)', kind: 'number' },
    ]),
  ],
  casilla_flotante: [
    EMB_A({ materiales: CASCO_GRANDE }),
    EMB_B(),
    EMB_C,
    EMB_E,
    bloqueExtra('Datos de la casilla', [
      { key: 'superficie_cubierta', label: 'Superficie cubierta (m²)', kind: 'number' },
      { key: 'amarre_propio', label: 'Amarre propio', kind: 'bool' },
      { key: 'flotacion', label: 'Remolque o flotadores', kind: 'text' },
    ]),
  ],
  pasajeros: [
    EMB_A({ materiales: CASCO_GRANDE }),
    EMB_B(),
    EMB_C,
    bloqueExtra('Datos de la lancha de pasajeros', [
      { key: 'capacidad_pasajeros', label: 'Capacidad de pasajeros', kind: 'number' },
      { key: 'habilitacion_prefectura', label: 'Habilitación de Prefectura', kind: 'bool' },
      { key: 'habilitacion_vencimiento', label: 'Vencimiento de la habilitación', kind: 'text' },
    ]),
  ],
  motor_fb: [
    bloqueExtra('El motor', [
      { key: 'marca', label: 'Marca', kind: 'text', col: 'marca' },
      { key: 'modelo', label: 'Modelo', kind: 'text' },
      { key: 'ano', label: 'Año', kind: 'number', col: 'ano' },
      { key: 'potencia_hp', label: 'Potencia (HP)', kind: 'number', col: 'potencia_hp' },
      {
        key: 'motor_ciclo',
        label: 'Ciclo',
        kind: 'select',
        options: ['2 tiempos', '4 tiempos', 'Diésel'],
      },
      { key: 'hs_uso', label: 'Horas de uso', kind: 'number', col: 'hs_uso' },
      {
        key: 'estado_motor',
        label: 'Estado',
        kind: 'select',
        options: ['Nuevo', 'Usado', 'A reparar'],
      },
      { key: 'eje', label: 'Eje', kind: 'select', options: ['Corto', 'Largo'] },
      { key: 'arranque', label: 'Arranque', kind: 'select', options: ['Manual', 'Eléctrico'] },
    ]),
  ],
  trailer: [
    bloqueExtra('El trailer', [
      { key: 'marca', label: 'Marca', kind: 'text', col: 'marca' },
      { key: 'ano', label: 'Año', kind: 'number', col: 'ano' },
      { key: 'capacidad_kg', label: 'Capacidad de carga (kg)', kind: 'number' },
      { key: 'largo_max_m', label: 'Largo máximo de la embarcación (m)', kind: 'decimal' },
      { key: 'ejes', label: 'Ejes', kind: 'number' },
      { key: 'luces', label: 'Luces', kind: 'bool' },
    ]),
  ],
  accesorios: [
    bloqueExtra('El accesorio', [
      { key: 'rubro', label: 'Rubro', kind: 'text' },
      { key: 'estado_detalle', label: 'Descripción y estado', kind: 'text' },
    ]),
  ],
};

// "Bimini" en lugar de "Toldo" + alfombras, tonós y parrilla (cliente, 28-dic).
// Lo guardado como "Toldo" en filas viejas se sigue mostrando tal cual.
const EQ_LANCHA = [
  'GPS',
  'Plotter',
  'Sonda',
  'VHF',
  'Bimini',
  'Tonó de proa',
  'Tonó de cockpit',
  'Alfombras',
  'Parrilla',
  'Escalera de baño',
  'Defensas',
  'Ancla',
  'Chalecos',
  'Matafuego',
  'Trailer incluido',
];
const EQ_CRUCERO = [
  'GPS',
  'Plotter',
  'Sonda',
  'Radar',
  'Piloto automático',
  'AIS',
  'VHF',
  'Cocina',
  'Heladera',
  'Aire acondicionado',
  'Generador',
  'Desalinizador',
  'TV',
];
const EQ_VELERO = [
  'Plotter',
  'Piloto automático',
  'VHF',
  'Molinete',
  'Winches eléctricos',
  'Spinnaker',
  'Genoa',
  'Panel solar',
  'Cocina',
  'Heladera',
];

export const EQUIPAMIENTO_POR_SUBTIPO: Record<string, string[]> = {
  lancha: EQ_LANCHA,
  day_cruiser: [
    ...EQ_LANCHA,
    'Cocina',
    'Heladera',
    'Ducha de popa',
    'Equipo de música',
    'Iluminación LED',
    'Aire acondicionado',
  ],
  crucero: EQ_CRUCERO,
  yate: [...EQ_CRUCERO, 'Jacuzzi', 'Tender', 'Equipo de buceo'],
  pesquera: ['Sonda', 'Plotter', 'Radar', 'VHF', 'Cañeros', 'Vivero', 'Bimini', 'Luces de pesca'],
  velero: EQ_VELERO,
  catamaran_vela: [...EQ_VELERO, 'Red de proa', 'Generador'],
  vela_deportiva: ['Trailer o carro', 'Funda', 'Velas de repuesto', 'GPS de regata'],
  semirrigido: [
    'GPS',
    'Sonda',
    'VHF',
    'Bimini',
    'Tonó de proa',
    'Alfombras',
    'Defensas',
    'Ancla',
    'Chalecos',
    'Trailer incluido',
  ],
  gomon: ['Remos', 'Bomba de inflado', 'Kit de reparación', 'Trailer', 'Chalecos'],
  moto_agua: [
    'Marcha atrás',
    'Sistema de audio',
    'Cuerda de rescate',
    'Plataforma',
    'Trailer incluido',
    'Cobertor',
  ],
  bote: ['Remos', 'Motor incluido', 'Chaleco', 'Ancla', 'Trailer o carro'],
  kayak: ['Pala incluida', 'Chaleco', 'Falda', 'Carátula', 'Soporte para techo'],
  paddle: ['Remo incluido', 'Inflador', 'Leash', 'Mochila', 'Aleta'],
  casilla_flotante: ['Panel solar', 'Tanque de agua', 'Generador', 'Cocina', 'Baño', 'Estufa'],
  pasajeros: ['Chalecos para todos', 'Matafuegos', 'Bodega', 'Bimini', 'Baño'],
  motor_fb: [],
  trailer: [],
  accesorios: [],
};

// Papeles de la embarcación (van al jsonb `papeles`).
export const PAPELES_EMBARCACION: CampoDef[] = [
  { key: 'matricula', label: 'Matrícula', kind: 'select', options: ['Sí', 'No', 'En trámite'] },
  {
    key: 'matricula_numero',
    label: 'Número de matrícula',
    kind: 'text',
    dependeDe: { key: 'matricula', value: 'Sí' },
    placeholder: 'Se muestra solo parcialmente',
  },
  { key: 'titulo_propiedad', label: 'Título de propiedad', kind: 'bool' },
  { key: 'libre_deuda', label: 'Libre de deuda', kind: 'bool' },
  { key: 'seguro_vigente', label: 'Seguro vigente', kind: 'bool' },
  { key: 'trailer_incluido', label: 'Trailer incluido', kind: 'bool' },
];

// Embarcación NUEVA en venta (típico de astillero): no tiene papeles todavía,
// así que en su lugar se declaran garantía y plazo de entrega. Van al mismo
// jsonb `papeles`. La usada (o sin condición cargada) sigue con los papeles.
export const GARANTIA_EMBARCACION: CampoDef[] = [
  { key: 'garantia', label: 'Garantía', kind: 'text' },
  {
    key: 'plazo_entrega',
    label: 'Plazo de entrega',
    kind: 'text',
  },
];

export function esEmbarcacionNueva(pub: {
  tipo_operacion?: string | null;
  condicion?: string | null;
}): boolean {
  return pub.tipo_operacion === 'venta' && pub.condicion === 'nueva';
}

// Qué se le pide (y se muestra) en el bloque de papeles según la condición.
export function camposPapelesEmbarcacion(pub: {
  tipo_operacion?: string | null;
  condicion?: string | null;
}): CampoDef[] {
  return esEmbarcacionNueva(pub) ? GARANTIA_EMBARCACION : PAPELES_EMBARCACION;
}

export function papelesAlDiaEmbarcacion(papeles: Record<string, unknown>): boolean {
  return (
    papeles['matricula'] === 'Sí' &&
    papeles['titulo_propiedad'] === true &&
    papeles['libre_deuda'] === true
  );
}

// ── Potencia en rango para astilleros (cliente, 28-dic) ─────────────────────
// El astillero ofrece el modelo con distintas motorizaciones: en su publicación
// "Potencia" se reemplaza por mínima y máxima. Van al jsonb `detalles` (sin
// col); la columna potencia_hp queda para dueños directos y brokers.

const POTENCIA_RANGO: CampoDef[] = [
  { key: 'potencia_min_hp', label: 'Potencia mínima (HP)', kind: 'number' },
  { key: 'potencia_max_hp', label: 'Potencia máxima (HP)', kind: 'number' },
];

// Bloques del paso de detalles según quién publica.
export function bloquesEmbarcacion(
  subtipo: string | null | undefined,
  esAstillero: boolean,
): BloqueDef[] {
  const base = subtipo ? (BLOQUES_EMBARCACION[subtipo] ?? []) : [];
  if (!esAstillero) return base;
  return base.map((b) => {
    const i = b.campos.findIndex((c) => c.key === 'potencia_hp');
    if (i < 0) return b;
    const campos = [...b.campos];
    campos.splice(i, 1, ...POTENCIA_RANGO);
    return { ...b, campos };
  });
}

// "40–115 HP" (o "desde 40 HP" / "hasta 115 HP") para la grilla de specs.
export function rangoPotenciaLabel(
  detalles: Record<string, unknown> | null | undefined,
): string | null {
  const min = detalles?.['potencia_min_hp'];
  const max = detalles?.['potencia_max_hp'];
  const hayMin = typeof min === 'number' && min > 0;
  const hayMax = typeof max === 'number' && max > 0;
  if (hayMin && hayMax) return min === max ? `${min} HP` : `${min}–${max} HP`;
  if (hayMin) return `desde ${min} HP`;
  if (hayMax) return `hasta ${max} HP`;
  return null;
}

// Las filas pre 28-dic guardaron "Fibra"; la opción ahora se llama
// "Fibra (PRFV)". Al hidratar la edición se mapea para que el chip aparezca
// seleccionado (en el detalle el valor guardado se muestra tal cual).
export function normalizarMaterialFibra(valores: Record<string, unknown>): Record<string, unknown> {
  const out = { ...valores };
  for (const key of ['material_casco', 'material']) {
    if (out[key] === 'Fibra') out[key] = 'Fibra (PRFV)';
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// PROPIEDADES
// ─────────────────────────────────────────────────────────────────────────────

export const CATEGORIAS_PROPIEDAD: Categoria[] = [
  {
    key: 'casas',
    label: 'Casas',
    subtipos: [
      { value: 'casa_isla', label: 'Casa de isla (Delta)' },
      { value: 'casa_ribera', label: 'Casa en ribera o costa' },
      { value: 'casa_barrio_nautico', label: 'Casa en barrio náutico o privado' },
      { value: 'casa_barrio_cerrado', label: 'Casa en barrio cerrado' },
    ],
  },
  {
    key: 'deptos',
    label: 'Departamentos y PH',
    subtipos: [
      { value: 'depto_nautico', label: 'Departamento en complejo náutico' },
      { value: 'depto_ph', label: 'Departamento o PH' },
    ],
  },
  {
    key: 'terrenos',
    label: 'Terrenos y lotes',
    subtipos: [
      { value: 'terreno_isla', label: 'Terreno en isla' },
      { value: 'lote_barrio_nautico', label: 'Lote en barrio náutico o privado' },
      { value: 'lote_barrio_cerrado', label: 'Lote en barrio cerrado' },
      { value: 'terreno_ribera', label: 'Terreno en ribera o costa' },
      { value: 'isla_fraccion', label: 'Isla o fracción grande' },
    ],
  },
  {
    key: 'quintas',
    label: 'Quintas y chacras',
    subtipos: [
      { value: 'quinta', label: 'Quinta' },
      { value: 'chacra_campo', label: 'Chacra o campo' },
    ],
  },
  {
    key: 'galpones',
    label: 'Depósitos, galpones y locales',
    subtipos: [
      { value: 'galpon_nave', label: 'Galpón o nave' },
      { value: 'deposito_guarderia', label: 'Depósito o guardería cubierta' },
      { value: 'astillero_taller', label: 'Astillero o taller náutico' },
      { value: 'local_comercial', label: 'Local comercial' },
    ],
  },
  {
    key: 'turismo',
    label: 'Turismo y gastronomía',
    subtipos: [
      { value: 'hosteria_cabanas', label: 'Hostería, posada o cabañas' },
      { value: 'camping_complejo', label: 'Camping o complejo recreativo' },
      { value: 'restaurante_parador', label: 'Restaurante, parador o buffet' },
    ],
  },
];
// Nota: la categoría "Muelles y espacios náuticos" de la spec enlaza al flujo
// de Espacios (camas y amarras, las publica el club desde la web): no se
// publica desde acá.

const PROP_A = (depto: boolean): BloqueDef => ({
  titulo: 'La vivienda',
  campos: [
    { key: 'ambientes', label: 'Ambientes', kind: 'number', col: 'ambientes' },
    { key: 'dormitorios', label: 'Dormitorios', kind: 'number', col: 'dormitorios' },
    { key: 'banos', label: 'Baños', kind: 'number', col: 'banos' },
    { key: 'cocheras', label: 'Cocheras', kind: 'number' },
    {
      key: 'ano_construccion',
      label: 'Año de construcción',
      kind: 'number',
      col: 'ano_construccion',
    },
    {
      key: 'superficie_total',
      label: 'Superficie total (m²)',
      kind: 'number',
      col: 'superficie_total',
    },
    {
      key: 'superficie_cubierta',
      label: 'Superficie cubierta (m²)',
      kind: 'number',
      col: 'superficie_cubierta',
    },
    ...(depto
      ? [
          {
            key: 'superficie_semicubierta',
            label: 'Superficie semicubierta (m²)',
            kind: 'number',
          } as CampoDef,
          { key: 'piso', label: 'Piso', kind: 'text', placeholder: 'Ej: 3º' } as CampoDef,
        ]
      : []),
    {
      key: 'material',
      label: 'Material',
      kind: 'select',
      options: ['Ladrillo', 'Madera', 'Mixto', 'Container', 'Otro'],
    },
    {
      key: 'estado_construccion',
      label: 'Estado',
      kind: 'select',
      options: ['A estrenar', 'Bueno', 'A refaccionar'],
    },
    { key: 'amoblada', label: 'Amoblada', kind: 'bool', soloAlquiler: true },
    { key: 'acepta_mascotas', label: 'Acepta mascotas', kind: 'bool', soloAlquiler: true },
  ],
});

const PROP_B = (hectareas: boolean): BloqueDef => ({
  titulo: 'El terreno',
  campos: [
    {
      key: 'superficie_total',
      label: hectareas ? 'Superficie total (ha)' : 'Superficie total (m²)',
      kind: 'number',
      col: 'superficie_total',
    },
    {
      key: 'superficie_unidad',
      label: 'Unidad',
      kind: 'select',
      options: hectareas ? ['Hectáreas', 'm²'] : ['m²', 'Hectáreas'],
    },
    { key: 'frente_m', label: 'Frente (m)', kind: 'number' },
    { key: 'fondo_m', label: 'Fondo (m)', kind: 'number' },
    {
      key: 'nivel_terreno',
      label: 'Nivel del terreno',
      kind: 'select',
      options: ['Alto con terraplén', 'Medio', 'Bajo o inundable'],
    },
    {
      key: 'vegetacion',
      label: 'Vegetación',
      kind: 'chips',
      options: ['Arbolado', 'Parquizado', 'Monte', 'Desmontado'],
    },
    {
      key: 'construcciones',
      label: 'Construcciones existentes',
      kind: 'chips',
      options: ['Casilla', 'Galpón de herramientas', 'Muelle', 'Cerco', 'Ninguna'],
    },
    {
      key: 'uso_posible',
      label: 'Uso posible',
      kind: 'chips',
      options: ['Vivienda', 'Turismo', 'Comercial', 'Forestal o productivo'],
    },
  ],
});

const PROP_C: BloqueDef = {
  titulo: 'Acceso y servicios del Delta',
  campos: [
    {
      key: 'como_se_llega',
      label: 'Cómo se llega',
      kind: 'chips',
      options: ['Lancha propia', 'Colectivo fluvial', 'Lancha taxi', 'Por tierra'],
    },
    {
      key: 'tiempo_desde_tigre',
      label: 'Tiempo desde Tigre',
      kind: 'select',
      options: ['Menos de 15 min', '15 a 30 min', '30 a 60 min', 'Más de 60 min'],
    },
    {
      key: 'energia',
      label: 'Energía',
      kind: 'chips',
      options: ['Red eléctrica', 'Panel solar', 'Generador', 'Sin energía'],
    },
    {
      key: 'agua',
      label: 'Agua',
      kind: 'chips',
      options: ['Pozo', 'Filtro o potabilizadora', 'Tanque', 'Agua de río con tratamiento'],
    },
    {
      key: 'saneamiento',
      label: 'Saneamiento',
      kind: 'chips',
      options: ['Cámara séptica o pozo', 'Biodigestor', 'Cloacas'],
    },
    { key: 'gas', label: 'Gas', kind: 'chips', options: ['Garrafa', 'Natural', 'Sin gas'] },
    {
      key: 'internet',
      label: 'Internet y señal',
      kind: 'chips',
      options: ['Fibra', 'Satelital', 'Señal móvil', 'Sin señal'],
    },
    { key: 'recoleccion_residuos', label: 'Recolección de residuos', kind: 'bool' },
  ],
};

const PROP_D: BloqueDef = {
  titulo: 'Servicios',
  campos: [
    {
      key: 'servicios',
      label: 'Servicios',
      kind: 'chips',
      options: [
        'Luz',
        'Agua corriente',
        'Gas natural',
        'Cloacas',
        'Calle pavimentada',
        'Alumbrado público',
        'Internet o fibra',
      ],
    },
  ],
};

const PROP_E = (soloAmarra?: boolean): BloqueDef => ({
  titulo: 'Frente al agua',
  campos: [
    ...(soloAmarra
      ? []
      : [
          {
            key: 'salida_agua',
            label: 'Tipo de salida',
            kind: 'select',
            options: [
              'Directa al río o arroyo',
              'A un canal',
              'A una laguna',
              'Sin salida al agua',
            ],
          } as CampoDef,
          {
            key: 'muelle',
            label: 'Muelle',
            kind: 'select',
            options: ['No tiene', 'Propio', 'Compartido'],
          } as CampoDef,
          {
            key: 'muelle_material',
            label: 'Material del muelle',
            kind: 'select',
            options: ['Madera', 'Hormigón', 'Metálico', 'Flotante'],
            dependeDe: { key: 'muelle', value: 'Propio' },
          } as CampoDef,
          {
            key: 'muelle_estado',
            label: 'Estado del muelle',
            kind: 'select',
            options: ['Bueno', 'Regular', 'A reparar'],
            dependeDe: { key: 'muelle', value: 'Propio' },
          } as CampoDef,
          {
            key: 'muelle_largo_m',
            label: 'Largo del muelle (m)',
            kind: 'number',
            dependeDe: { key: 'muelle', value: 'Propio' },
          } as CampoDef,
        ]),
    {
      key: 'amarra',
      label: 'Amarra',
      kind: 'select',
      options: ['No', 'Incluida en la venta', 'Disponible aparte'],
    },
    ...(soloAmarra
      ? []
      : [
          {
            key: 'rampa_guinche',
            label: 'Rampa y guinche',
            kind: 'chips',
            options: ['Rampa', 'Guinche o grúa'],
          } as CampoDef,
          { key: 'calado_m', label: 'Calado aproximado (m)', kind: 'decimal' } as CampoDef,
        ]),
  ],
});

const PROP_F = (lote: boolean): BloqueDef => ({
  titulo: 'El barrio o complejo',
  campos: [
    { key: 'seguridad_24h', label: 'Seguridad 24 h', kind: 'bool' },
    { key: 'marina_propia', label: 'Marina propia', kind: 'bool' },
    {
      key: 'amenities_barrio',
      label: 'Amenities del barrio',
      kind: 'chips',
      options: [
        'Club house',
        'Canchas deportivas',
        'Pileta',
        'Gimnasio',
        'Salón de usos múltiples',
        'Guardería náutica',
        'Escuela',
      ],
    },
    ...(lote
      ? [
          { key: 'plazo_construir', label: 'Plazo para construir', kind: 'text' } as CampoDef,
          { key: 'fos_fot', label: 'FOS y FOT', kind: 'text' } as CampoDef,
          {
            key: 'reglamento_construccion',
            label: 'Reglamento de construcción',
            kind: 'bool',
          } as CampoDef,
        ]
      : []),
  ],
});

// Subtipos con bloque C/D según la zona: C si la zona es de Delta o isla.
export const ZONAS_DELTA = ['Delta', 'Delta de Tigre', 'Delta de San Fernando'];

export function esZonaDelta(
  zona: string | null | undefined,
  subtipo: string | null | undefined,
): boolean {
  if (subtipo && ['casa_isla', 'terreno_isla', 'isla_fraccion'].includes(subtipo)) return true;
  return !!zona && ZONAS_DELTA.includes(zona);
}

type BloquesPropiedad = (opts: { zonaDelta: boolean }) => BloqueDef[];

const comercialG = (titulo: string, campos: CampoDef[]): BloqueDef => ({ titulo, campos });

export const BLOQUES_PROPIEDAD: Record<string, BloquesPropiedad> = {
  casa_isla: () => [
    PROP_A(false),
    bloqueExtra('El terreno', [
      {
        key: 'nivel_terreno',
        label: 'Nivel del terreno',
        kind: 'select',
        options: ['Alto con terraplén', 'Medio', 'Bajo o inundable'],
      },
    ]),
    PROP_C,
    PROP_E(),
  ],
  casa_ribera: () => [PROP_A(false), PROP_D, PROP_E()],
  casa_barrio_nautico: () => [PROP_A(false), PROP_D, PROP_E(), PROP_F(false)],
  casa_barrio_cerrado: () => [
    PROP_A(false),
    PROP_D,
    PROP_F(false),
    bloqueExtra('Cercanía', [
      {
        key: 'cercania_marina',
        label: 'Cercanía a una marina',
        kind: 'select',
        options: ['Menos de 5 km', 'De 5 a 15 km', 'Más de 15 km'],
      },
    ]),
  ],
  depto_nautico: () => [PROP_A(true), PROP_D, PROP_E(true), PROP_F(false)],
  depto_ph: () => [PROP_A(true), PROP_D],
  terreno_isla: () => [PROP_B(false), PROP_C, PROP_E()],
  lote_barrio_nautico: () => [PROP_B(false), PROP_D, PROP_E(), PROP_F(true)],
  lote_barrio_cerrado: () => [
    PROP_B(false),
    PROP_D,
    PROP_F(true),
    bloqueExtra('Cercanía', [
      {
        key: 'cercania_marina',
        label: 'Cercanía a una marina',
        kind: 'select',
        options: ['Menos de 5 km', 'De 5 a 15 km', 'Más de 15 km'],
      },
    ]),
  ],
  terreno_ribera: () => [
    PROP_B(false),
    PROP_D,
    PROP_E(),
    bloqueExtra('Zonificación', [{ key: 'zonificacion', label: 'Zonificación', kind: 'text' }]),
  ],
  isla_fraccion: () => [PROP_B(true), PROP_C, PROP_E()],
  quinta: () => [
    PROP_A(false),
    PROP_B(false),
    PROP_D,
    bloqueExtra('Cercanía', [
      {
        key: 'distancia_rio',
        label: 'Distancia al río',
        kind: 'select',
        options: ['Menos de 1 km', 'De 1 a 5 km', 'Más de 5 km'],
      },
    ]),
  ],
  chacra_campo: () => [
    PROP_B(true),
    bloqueExtra('Datos del campo', [
      {
        key: 'aptitud',
        label: 'Aptitud',
        kind: 'chips',
        options: ['Ganadera', 'Agrícola', 'Forestal', 'Hortícola', 'Mixta'],
      },
      {
        key: 'mejoras',
        label: 'Mejoras',
        kind: 'chips',
        options: ['Casa', 'Galpón', 'Corrales', 'Tambo', 'Alambrado'],
      },
      {
        key: 'agua_campo',
        label: 'Agua',
        kind: 'chips',
        options: ['Pozo', 'Molino', 'Río o arroyo', 'Red'],
      },
      {
        key: 'energia_campo',
        label: 'Energía',
        kind: 'chips',
        options: ['Red eléctrica', 'Panel solar', 'Generador', 'Sin energía'],
      },
      {
        key: 'camino',
        label: 'Camino de acceso',
        kind: 'select',
        options: ['Asfalto', 'Mejorado', 'Tierra'],
      },
    ]),
  ],
  galpon_nave: ({ zonaDelta }) => [
    comercialG('El galpón', [
      {
        key: 'superficie_cubierta',
        label: 'Superficie cubierta (m²)',
        kind: 'number',
        col: 'superficie_cubierta',
      },
      { key: 'superficie_descubierta', label: 'Superficie descubierta (m²)', kind: 'number' },
      { key: 'altura_libre_m', label: 'Altura libre (m)', kind: 'decimal' },
      {
        key: 'tipo_piso',
        label: 'Tipo de piso',
        kind: 'select',
        options: ['Hormigón', 'Alisado', 'Otro'],
      },
      { key: 'portones', label: 'Cantidad de portones', kind: 'number' },
      { key: 'portones_alto_m', label: 'Alto de portones (m)', kind: 'decimal' },
      { key: 'muelle_carga', label: 'Muelle de carga', kind: 'bool' },
      { key: 'puente_grua_tn', label: 'Puente grúa (tn)', kind: 'number' },
      { key: 'energia_trifasica_kva', label: 'Energía trifásica (kVA)', kind: 'number' },
      { key: 'playon', label: 'Playón de maniobras', kind: 'bool' },
      { key: 'oficinas', label: 'Oficinas (cantidad)', kind: 'number' },
      { key: 'banos_vestuarios', label: 'Baños y vestuarios', kind: 'bool' },
      {
        key: 'habilitacion_tipo',
        label: 'Habilitación',
        kind: 'select',
        options: ['Industrial', 'Comercial', 'Depósito', 'En trámite', 'Ninguna'],
      },
    ]),
    zonaDelta ? PROP_C : PROP_D,
  ],
  deposito_guarderia: ({ zonaDelta }) => [
    comercialG('El depósito o guardería', [
      {
        key: 'superficie_cubierta',
        label: 'Superficie cubierta (m²)',
        kind: 'number',
        col: 'superficie_cubierta',
      },
      { key: 'altura_libre_m', label: 'Altura libre (m)', kind: 'decimal' },
      { key: 'porton_ancho_m', label: 'Portón: ancho (m)', kind: 'decimal' },
      { key: 'porton_alto_m', label: 'Portón: alto (m)', kind: 'decimal' },
      { key: 'capacidad_embarcaciones', label: 'Capacidad (embarcaciones)', kind: 'number' },
      { key: 'eslora_maxima_m', label: 'Eslora máxima (m)', kind: 'decimal' },
      { key: 'rampa_varadero', label: 'Rampa o varadero', kind: 'bool' },
      { key: 'travel_lift_tn', label: 'Travel lift o grúa (tn)', kind: 'number' },
      { key: 'seguridad', label: 'Seguridad', kind: 'chips', options: ['Vigilancia', 'Cámaras'] },
      { key: 'agua_luz', label: 'Agua y luz', kind: 'bool' },
      { key: 'oficina', label: 'Oficina', kind: 'bool' },
      { key: 'banos', label: 'Baños', kind: 'number', col: 'banos' },
    ]),
    zonaDelta ? PROP_C : PROP_D,
    PROP_E(),
  ],
  astillero_taller: ({ zonaDelta }) => [
    comercialG('El astillero o taller', [
      {
        key: 'superficie_cubierta',
        label: 'Superficie cubierta (m²)',
        kind: 'number',
        col: 'superficie_cubierta',
      },
      { key: 'superficie_descubierta', label: 'Superficie descubierta (m²)', kind: 'number' },
      { key: 'varadero_rampa', label: 'Varadero o rampa', kind: 'bool' },
      { key: 'travel_lift_tn', label: 'Travel lift o puente grúa (tn)', kind: 'number' },
      { key: 'calado_m', label: 'Calado (m)', kind: 'decimal' },
      { key: 'taller_oficinas', label: 'Taller y oficinas', kind: 'bool' },
      { key: 'muelle_propio', label: 'Muelle propio', kind: 'bool' },
      {
        key: 'equipamiento_incluido',
        label: 'Equipamiento incluido',
        kind: 'select',
        options: ['Sí', 'No', 'A convenir'],
      },
      { key: 'habilitacion_texto', label: 'Habilitación', kind: 'text' },
    ]),
    zonaDelta ? PROP_C : PROP_D,
    PROP_E(),
  ],
  local_comercial: ({ zonaDelta }) => [
    comercialG('El local', [
      {
        key: 'superficie_cubierta',
        label: 'Superficie cubierta (m²)',
        kind: 'number',
        col: 'superficie_cubierta',
      },
      { key: 'frente_m', label: 'Frente (m)', kind: 'number' },
      { key: 'vidriera', label: 'Vidriera', kind: 'bool' },
      { key: 'banos', label: 'Baños (cantidad)', kind: 'number', col: 'banos' },
      { key: 'cocina', label: 'Cocina', kind: 'bool' },
      { key: 'deposito', label: 'Depósito', kind: 'bool' },
      { key: 'habilitacion_texto', label: 'Habilitación', kind: 'text' },
      { key: 'rubro_actual', label: 'Rubro actual', kind: 'text' },
      {
        key: 'ubicacion_local',
        label: 'Ubicación',
        kind: 'select',
        options: ['Calle', 'Galería', 'Puerto o marina'],
      },
    ]),
    zonaDelta ? PROP_C : PROP_D,
  ],
  hosteria_cabanas: ({ zonaDelta }) => [
    comercialG('La hostería o cabañas', [
      { key: 'habitaciones', label: 'Habitaciones o cabañas', kind: 'number' },
      { key: 'plazas', label: 'Plazas', kind: 'number' },
      { key: 'banos', label: 'Baños', kind: 'number', col: 'banos' },
      {
        key: 'servicios_hosteria',
        label: 'Servicios',
        kind: 'chips',
        options: [
          'Desayuno',
          'Restaurante',
          'Pileta',
          'Muelle propio',
          'Parrilla',
          'Spa',
          'WiFi',
          'Estacionamiento',
          'Amarras para huéspedes',
        ],
      },
      { key: 'habilitacion_turistica', label: 'Habilitación turística', kind: 'bool' },
      { key: 'fondo_comercio', label: 'Se vende con fondo de comercio', kind: 'bool' },
      { key: 'equipada', label: 'Equipada', kind: 'bool' },
    ]),
    zonaDelta ? PROP_C : PROP_D,
    PROP_E(),
  ],
  camping_complejo: ({ zonaDelta }) => [
    comercialG('El camping o complejo', [
      { key: 'parcelas', label: 'Parcelas (cantidad)', kind: 'number' },
      { key: 'sanitarios', label: 'Sanitarios (cantidad)', kind: 'number' },
      { key: 'proveeduria', label: 'Proveeduría', kind: 'bool' },
      { key: 'fogones', label: 'Fogones', kind: 'bool' },
      { key: 'electricidad_parcelas', label: 'Electricidad en parcelas', kind: 'bool' },
      { key: 'muelle_propio', label: 'Muelle', kind: 'bool' },
      { key: 'habilitacion_texto', label: 'Habilitación', kind: 'text' },
    ]),
    zonaDelta ? PROP_C : PROP_D,
    PROP_E(),
  ],
  restaurante_parador: ({ zonaDelta }) => [
    comercialG('El restaurante o parador', [
      { key: 'cubiertos', label: 'Capacidad en cubiertos', kind: 'number' },
      { key: 'cocina_equipada', label: 'Cocina equipada', kind: 'bool' },
      { key: 'barra', label: 'Barra', kind: 'bool' },
      { key: 'salon_deck', label: 'Salón y deck', kind: 'bool' },
      { key: 'muelle_clientes', label: 'Muelle para clientes', kind: 'bool' },
      { key: 'habilitacion_texto', label: 'Habilitación gastronómica', kind: 'text' },
      { key: 'fondo_comercio', label: 'Fondo de comercio incluido', kind: 'bool' },
      { key: 'equipamiento_incluido_bool', label: 'Equipamiento incluido', kind: 'bool' },
    ]),
    zonaDelta ? PROP_C : PROP_D,
    PROP_E(),
  ],
};

const AMEN_CASA = [
  'Pileta',
  'Parrilla',
  'Quincho',
  'Jacuzzi / hidromasaje',
  'Sauna',
  'Solárium',
  'Jardín',
  'Terraza',
  'Galería',
  'Cocina equipada',
  'Aire acondicionado',
  'Calefacción',
  'Hogar o salamandra',
  'WiFi',
  'Alarma o cámaras',
  'Cochera cubierta',
];
const AMEN_ISLA = [
  ...AMEN_CASA,
  'Deck sobre el agua',
  'Panel solar',
  'Generador',
  'Tanque de agua',
  'Bomba de agua',
  'Casa de huéspedes',
  'Galpón de herramientas',
  'Estufa a leña',
  'Antena de internet',
];
const AMEN_DEPTO = [
  'Balcón',
  'Terraza propia',
  'Baulera',
  'Cochera',
  'Lavadero',
  'Ascensor',
  'Vista al río',
  'Pileta del edificio',
  'Salón de usos múltiples',
  'Gimnasio',
  'Seguridad 24 h',
  'Aire acondicionado',
  'Calefacción',
  'Cocina equipada',
  'WiFi',
];
const AMEN_QUINTA = [
  'Pileta',
  'Parrilla',
  'Quincho',
  'Cancha',
  'Huerta',
  'Arboleda',
  'Casa de caseros',
  'Riego',
  'Cerco perimetral',
  'Galpón',
];

export const AMENITIES_POR_SUBTIPO: Record<string, string[]> = {
  casa_isla: AMEN_ISLA,
  casa_ribera: AMEN_CASA,
  casa_barrio_nautico: AMEN_CASA,
  casa_barrio_cerrado: AMEN_CASA,
  depto_nautico: AMEN_DEPTO,
  depto_ph: AMEN_DEPTO,
  quinta: AMEN_QUINTA,
};

// Papeles de la propiedad (van al jsonb `papeles`).
export function papelesPropiedad(subtipo: string | null): CampoDef[] {
  const esDeptoOBarrio =
    !!subtipo &&
    [
      'depto_nautico',
      'depto_ph',
      'casa_barrio_nautico',
      'casa_barrio_cerrado',
      'lote_barrio_nautico',
      'lote_barrio_cerrado',
    ].includes(subtipo);
  const esComercial =
    !!subtipo &&
    [
      'galpon_nave',
      'deposito_guarderia',
      'astillero_taller',
      'local_comercial',
      'hosteria_cabanas',
      'camping_complejo',
      'restaurante_parador',
    ].includes(subtipo);
  return [
    {
      key: 'titularidad',
      label: 'Titularidad',
      kind: 'select',
      options: [
        'Escritura',
        'Boleto de compraventa',
        'Derecho posesorio',
        'Concesión o permiso de uso',
        'En sucesión',
      ],
    },
    {
      key: 'plano_mensura',
      label: 'Plano de mensura',
      kind: 'select',
      options: ['Sí', 'No', 'En trámite'],
    },
    { key: 'impuestos_al_dia', label: 'Impuestos y tasas al día', kind: 'bool' },
    { key: 'libre_gravamenes', label: 'Libre de gravámenes e hipotecas', kind: 'bool' },
    ...(esDeptoOBarrio
      ? [
          {
            key: 'reglamento_copropiedad',
            label: 'Reglamento de copropiedad',
            kind: 'bool',
          } as CampoDef,
        ]
      : []),
    ...(esComercial
      ? [
          {
            key: 'habilitacion_vigente',
            label: 'Habilitación vigente',
            kind: 'select',
            options: ['Sí', 'En trámite', 'No'],
          } as CampoDef,
        ]
      : []),
  ];
}

// El sello pide plano de mensura solo donde la tierra es el producto.
const SUBTIPOS_CON_MENSURA = [
  'terreno_isla',
  'lote_barrio_nautico',
  'lote_barrio_cerrado',
  'terreno_ribera',
  'isla_fraccion',
  'quinta',
  'chacra_campo',
];

export function papelesAlDiaPropiedad(
  papeles: Record<string, unknown>,
  subtipo: string | null,
): boolean {
  const base =
    papeles['titularidad'] === 'Escritura' &&
    papeles['impuestos_al_dia'] === true &&
    papeles['libre_gravamenes'] === true;
  if (!base) return false;
  if (subtipo && SUBTIPOS_CON_MENSURA.includes(subtipo)) return papeles['plano_mensura'] === 'Sí';
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers comunes
// ─────────────────────────────────────────────────────────────────────────────

export function getSubtipoLabel(
  categorias: Categoria[],
  subtipo: string | null | undefined,
): string | null {
  if (!subtipo) return null;
  for (const c of categorias) {
    const s = c.subtipos.find((x) => x.value === subtipo);
    if (s) return s.label;
  }
  return null;
}

export function getCategoriaDeSubtipo(
  categorias: Categoria[],
  subtipo: string | null | undefined,
): Categoria | null {
  if (!subtipo) return null;
  return categorias.find((c) => c.subtipos.some((s) => s.value === subtipo)) ?? null;
}

// Mapeo del `tipo` enum histórico al subtipo nuevo, para que las filas viejas
// entren en los filtros (las nuevas guardan subtipo directo).
export const SUBTIPO_DESDE_TIPO_EMBARCACION: Record<string, string> = {
  lancha: 'lancha',
  day_cruiser: 'day_cruiser',
  yate: 'crucero', // el label histórico de 'yate' era "Crucero"
  velero: 'velero',
  semirrigido: 'semirrigido',
  jet_ski: 'moto_agua',
  moto_agua: 'moto_agua',
};

export const SUBTIPO_DESDE_TIPO_PROPIEDAD: Record<string, string> = {
  casa_isla: 'casa_isla',
  casa_muelle: 'casa_ribera',
  casa_amarra: 'casa_barrio_nautico',
  terreno_muelle: 'terreno_ribera',
  // terreno_vacio no tiene equivalente claro: queda fuera de los filtros nuevos
};

export function subtipoEfectivoEmbarcacion(pub: {
  subtipo?: string | null;
  tipo_embarcacion?: string | null;
}): string | null {
  return (
    pub.subtipo ??
    (pub.tipo_embarcacion ? (SUBTIPO_DESDE_TIPO_EMBARCACION[pub.tipo_embarcacion] ?? null) : null)
  );
}

export function subtipoEfectivoPropiedad(pub: {
  subtipo?: string | null;
  tipo_propiedad?: string | null;
}): string | null {
  return (
    pub.subtipo ??
    (pub.tipo_propiedad ? (SUBTIPO_DESDE_TIPO_PROPIEDAD[pub.tipo_propiedad] ?? null) : null)
  );
}

// Vencimiento (mig 0046): una publicación sin vence_el (fila pre-migración
// leída por un cliente viejo) se trata como vigente.
export function estaVencida(pub: { vence_el?: string | null }): boolean {
  return !!pub.vence_el && new Date(pub.vence_el).getTime() < Date.now();
}

export const MOTIVOS_REPORTE = [
  { value: 'datos_falsos', label: 'Datos falsos' },
  { value: 'duplicada', label: 'Publicación duplicada' },
  { value: 'estafa', label: 'Posible estafa' },
  { value: 'otro', label: 'Otro' },
];

// Etiquetas "Con muelle" / "Con amarra" derivadas del bloque Frente al agua.
export function etiquetasFrenteAlAgua(detalles: Record<string, unknown>): string[] {
  const out: string[] = [];
  if (detalles['muelle'] === 'Propio' || detalles['muelle'] === 'Compartido')
    out.push('Con muelle');
  if (detalles['amarra'] === 'Incluida en la venta' || detalles['amarra'] === 'Disponible aparte')
    out.push('Con amarra');
  return out;
}
