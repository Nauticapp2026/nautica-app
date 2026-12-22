import { CATEGORIAS_SERVICIO } from '@/lib/marketplace/publicacion';

/**
 * Carga de servicios del directorio desde el panel del club (sección Directorio).
 *
 * Las reglas son las de la app móvil (`servicio-form.tsx`): este archivo las
 * copia a propósito para que lo que se cargue acá se vea igual en la app. Si
 * allá cambian una regla, hay que cambiarla acá.
 *
 * Vive fuera de `src/app/actions/` (archivos `'use server'` solo pueden exportar
 * funciones async) y lo comparten el formulario (cliente) y la acción (servidor).
 */

export const CATEGORIAS_SERVICIO_LISTA: { value: string; label: string }[] = Object.entries(
  CATEGORIAS_SERVICIO,
).map(([value, label]) => ({ value, label }));

/** Máximo de fotos por negocio (el mismo tope que la app). */
export const MAX_IMAGENES_SERVICIO = 10;

export const CATEGORIA_ASTILLERO = 'astilleros';

export type ServicioInput = {
  nombreServicio: string;
  categoria: string;
  /** Solo para servicios que no son astillero (el astillero carga un solo nombre). */
  proveedorEmpresa: string;
  /** Teléfono; en un astillero es el WhatsApp. */
  telefono: string;
  email: string;
  /** Texto: se convierte a número al guardar. Solo para servicios que no son astillero. */
  precioHora: string;
  /** Dirección exacta o zona. */
  zona: string;
  /** Solo astilleros. */
  horarios: string;
  descripcion: string;
  imagenUrls: string[];
};

export const SERVICIO_VACIO: ServicioInput = {
  nombreServicio: '',
  categoria: '',
  proveedorEmpresa: '',
  telefono: '',
  email: '',
  precioHora: '',
  zona: '',
  horarios: '',
  descripcion: '',
  imagenUrls: [],
};

export function esAstillero(categoria: string): boolean {
  return categoria === CATEGORIA_ASTILLERO;
}

export type ErroresServicio = Partial<Record<keyof ServicioInput, string>>;

/** Misma validación que `validateServicio` de la app. */
export function validarServicio(v: ServicioInput): ErroresServicio {
  const errores: ErroresServicio = {};
  const astillero = esAstillero(v.categoria);

  if (!v.nombreServicio.trim()) errores.nombreServicio = 'Requerido';
  if (!v.categoria) errores.categoria = 'Requerido';
  if (!astillero && !v.proveedorEmpresa.trim()) errores.proveedorEmpresa = 'Requerido';

  if (!v.telefono.trim()) {
    errores.telefono = 'Requerido';
  } else if (astillero) {
    const digitos = v.telefono.replace(/\D/g, '');
    if (digitos.length < 10 || digitos.length > 13) {
      errores.telefono = 'Revisá el número: tiene que tener entre 10 y 13 dígitos';
    }
  }

  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) {
    errores.email = 'Email inválido';
  }

  if (!astillero && v.precioHora.trim()) {
    const n = Number(v.precioHora.replace(',', '.'));
    if (Number.isNaN(n) || n < 0) errores.precioHora = 'Número inválido';
  }
  return errores;
}

/**
 * Lo que se guarda en `marketplace_servicios`, igual para alta y edición.
 * Reglas del astillero: un solo nombre (`proveedor_empresa` = `nombre_servicio`,
 * porque la columna es NOT NULL), sin precio por hora, y el WhatsApp obligatorio
 * va en `telefono`. Los horarios solo se piden al astillero.
 */
export function servicioAColumnas(v: ServicioInput) {
  const astillero = esAstillero(v.categoria);
  const nombre = v.nombreServicio.trim();
  return {
    nombreServicio: nombre,
    categoria: v.categoria,
    proveedorEmpresa: astillero ? nombre : v.proveedorEmpresa.trim(),
    telefono: v.telefono.trim(),
    email: v.email.trim() || null,
    precioHora: !astillero && v.precioHora.trim() ? v.precioHora.replace(',', '.').trim() : null,
    zona: v.zona.trim() || null,
    descripcion: v.descripcion.trim() || null,
    imagenUrls: v.imagenUrls,
    horarios: astillero ? v.horarios.trim() || null : null,
  };
}
