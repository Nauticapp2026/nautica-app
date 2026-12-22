-- 0183 — Rol "Operador de tienda" y usuarios de Prefectura.
--
-- Pedido del cliente (22-dic-2026, puntos 18 y 19 de la lista de astilleros y NautiShop):
--
-- 18. Operador de tienda: un usuario del club que ve SOLO la Tienda (Datos,
--     Productos, Pedidos). Es un rol DENTRO de una guardería, así que es un
--     valor nuevo del enum `rol` y se asigna con una membership, como los demás.
--     ADD VALUE no se puede deshacer: el valor queda en el enum para siempre.
--
-- 19. Prefectura: un usuario de PLATAFORMA que ve solo Salidas, de todos los
--     clubes (consulta). No pertenece a ningún club, así que no es un rol del
--     enum sino un flag del perfil, igual que `is_super_admin`: no abre ninguna
--     otra sección del panel de plataforma.
--
-- La web lee con Drizzle (la RLS no aplica); la app móvil no usa ni el valor ni
-- la columna, así que las filas existentes no cambian.

ALTER TYPE rol ADD VALUE IF NOT EXISTS 'operador_tienda';

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_prefectura boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN profiles.is_prefectura IS
  'Usuario de Prefectura (plataforma, cross-tenant): ve solo Salidas de todos los clubes, en consulta. No es un rol de club.';
