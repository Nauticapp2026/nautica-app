/**
 * Listas fijas del módulo Bienes de uso. Las listas que el club puede ampliar (tipo, rubro,
 * subrubro, marca, ubicación, aseguradora, tipos de intervención, falla, insumo e inspección…)
 * están en `lib/catalogos-club.ts`. Módulo plano (sin 'use server').
 */

import type { Opcion } from '@/lib/catalogos-club';

export const ESTADOS_BIEN: (Opcion & { clase: string })[] = [
  { value: 'activo', label: 'Activo', clase: 'bg-teal-tint text-primary' },
  { value: 'inactivo', label: 'Inactivo', clase: 'bg-foam text-ink-muted' },
  { value: 'en_reparacion', label: 'En reparación', clase: 'bg-warning-bg text-warning' },
  { value: 'otro', label: 'Otro', clase: 'bg-foam text-ink-muted' },
];

export const FORMAS_ADQUISICION: Opcion[] = [
  { value: 'propia', label: 'Propia' },
  { value: 'alquilado', label: 'Alquilado' },
  { value: 'leasing', label: 'Leasing' },
  { value: 'donacion', label: 'Donación' },
  { value: 'otro', label: 'Otro' },
];

/** Años de vida útil que se ofrecen en el desplegable. */
export const VIDAS_UTILES: Opcion[] = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 40, 50].map(
  (n) => ({ value: String(n), label: n === 1 ? '1 año' : `${n} años` }),
);

/** Métodos de amortización (lista de la solapa Datos contables). */
export const METODOS_AMORTIZACION: Opcion[] = [
  { value: 'lineal', label: 'Lineal' },
  { value: 'saldo_decreciente', label: 'Saldo decreciente' },
  { value: 'unidades_producidas', label: 'Unidades producidas' },
];

export const FRECUENCIAS: Opcion[] = [
  { value: 'dias', label: 'Días' },
  { value: 'meses', label: 'Meses' },
  { value: 'horas', label: 'Horas de uso' },
];

export const RESULTADOS_INSPECCION: (Opcion & { clase: string })[] = [
  { value: 'ok', label: 'Sin observaciones', clase: 'bg-teal-tint text-primary' },
  { value: 'observado', label: 'Con observaciones', clase: 'bg-warning-bg text-warning' },
  { value: 'no_apto', label: 'No apto para operar', clase: 'bg-danger-bg text-danger' },
];

export const ROLES_EMPLEADO_BIEN = ['autorizado', 'mantenimiento'] as const;
export type RolEmpleadoBien = (typeof ROLES_EMPLEADO_BIEN)[number];

/** 1 = lunes … 7 = domingo (mismo orden que el legajo). */
export const DIAS_SEMANA: Opcion[] = [
  { value: '1', label: 'Lunes' },
  { value: '2', label: 'Martes' },
  { value: '3', label: 'Miércoles' },
  { value: '4', label: 'Jueves' },
  { value: '5', label: 'Viernes' },
  { value: '6', label: 'Sábado' },
  { value: '7', label: 'Domingo' },
];
