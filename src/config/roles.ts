export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMINISTRADOR_GENERAL: 'administrador_general',
  ADMINISTRATIVO: 'administrativo',
  OPERARIO: 'operario',
  MARINERO: 'marinero',
  CONTABLE: 'contable',
  MANTENIMIENTO: 'mantenimiento',
  COMUNICACIONES: 'comunicaciones',
  RESTAURANTES: 'restaurantes',
  OPERADOR_TIENDA: 'operador_tienda',
  SEGURIDAD: 'seguridad',
  SOCIO: 'socio',
  INVITADO: 'invitado',
  PROVEEDOR: 'proveedor',
} as const;

export type Rol = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: Rol[] = Object.values(ROLES);

// Roles con acceso administrativo a la guardería.
// administrativo tiene exactamente los mismos permisos que administrador_general.
export const ADMIN_ROLES: Rol[] = [
  ROLES.SUPER_ADMIN,
  ROLES.ADMINISTRADOR_GENERAL,
  ROLES.ADMINISTRATIVO,
  ROLES.CONTABLE,
];

// Roles de staff operativo
export const STAFF_ROLES: Rol[] = [
  ROLES.OPERARIO,
  ROLES.MARINERO,
  ROLES.MANTENIMIENTO,
  ROLES.COMUNICACIONES,
  ROLES.RESTAURANTES,
  ROLES.OPERADOR_TIENDA,
  ROLES.SEGURIDAD,
];

// Quién puede gestionar la Tienda del club (Datos, Productos, Pedidos): los dos admins que ya
// podían, más el Operador de tienda, que solo ve esa sección. `contable` queda afuera como hasta
// ahora. El super admin entra siempre (se chequea aparte con `profile.isSuperAdmin`).
export const TIENDA_ROLES: Rol[] = [
  ROLES.ADMINISTRADOR_GENERAL,
  ROLES.ADMINISTRATIVO,
  ROLES.OPERADOR_TIENDA,
];

// Roles asignables como membership en una guardería desde el panel super
// admin. `super_admin` se modela aparte vía `profiles.is_super_admin`.
export const MEMBERSHIP_ROLES = [
  ROLES.ADMINISTRADOR_GENERAL, // Admin
  ROLES.ADMINISTRATIVO, // Administrativo
  ROLES.COMUNICACIONES, // Comunicaciones
  ROLES.CONTABLE, // Contable
  ROLES.INVITADO, // Invitado
  ROLES.MANTENIMIENTO, // Mantenimiento
  ROLES.OPERARIO, // Operario
  ROLES.MARINERO, // Marinero
  ROLES.SEGURIDAD, // Portería / Seguridad
  ROLES.PROVEEDOR, // Proveedor
  ROLES.RESTAURANTES, // Restaurantes
  ROLES.OPERADOR_TIENDA, // Operador de tienda
  ROLES.SOCIO, // Socio
] as const;

export const ROL_LABELS: Record<Rol, string> = {
  super_admin: 'Super admin',
  administrador_general: 'Admin',
  administrativo: 'Administrativo',
  operario: 'Operario',
  marinero: 'Marinero',
  contable: 'Contable',
  mantenimiento: 'Mantenimiento',
  comunicaciones: 'Comunicaciones',
  restaurantes: 'Restaurantes',
  operador_tienda: 'Operador de tienda',
  seguridad: 'Portería / Seguridad',
  socio: 'Socio',
  invitado: 'Invitado',
  proveedor: 'Proveedor',
};
