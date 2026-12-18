-- 0182 — Estado "bloqueado" para espacios, con el motivo del bloqueo.
--
-- Un espacio bloqueado es uno que el club no puede alquilar por una razón suya:
-- está roto, lo usa el dueño, está en obra. No es "ocupado" (eso implica un
-- socio y una tarifa) ni "disponible" (no se puede dar).
--
-- `motivo_bloqueo` es texto libre a propósito: el pedido fue justamente poder
-- escribir la razón, que cambia de club en club. Solo tiene sentido cuando
-- `estado = 'bloqueado'`; el server action lo limpia al salir de ese estado.
--
-- El trigger de la 0181 (espacios_liberar_sin_ocupante_trg) no se toca: solo
-- mira el par ocupante/ocupado y un espacio bloqueado no entra en ese caso.

ALTER TYPE estado_espacio ADD VALUE IF NOT EXISTS 'bloqueado';

ALTER TABLE espacios ADD COLUMN IF NOT EXISTS motivo_bloqueo text;

COMMENT ON COLUMN espacios.motivo_bloqueo IS
  'Por qué el espacio está bloqueado (texto libre). Solo con estado = bloqueado.';
