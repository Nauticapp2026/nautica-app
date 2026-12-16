-- Un espacio marcado "ocupado" sin ocupante queda trabado: la ficha del socio
-- solo ofrece los "disponible", así que el club no puede reasignarlo, y como
-- no tiene ocupante tampoco se factura. Lugar que no se vende ni se cobra.
--
-- Pasa sin que nadie lo haga a mano: `espacios.ocupante_id` referencia a
-- `profiles` con ON DELETE SET NULL, así que al borrar un perfil Postgres
-- limpia el ocupante y deja el estado en "ocupado". El código de la app ya
-- cuida las dos direcciones (ver updateEspacio en actions/espacios.ts), pero
-- un borrado de perfil no pasa por ahí: lo resuelve la base.
--
-- "Reservado" se respeta: sirve para guardarle el lugar a alguien, con o sin
-- ocupante cargado.

create or replace function public.espacios_liberar_sin_ocupante()
returns trigger
language plpgsql
as $$
begin
  if new.ocupante_id is null and new.estado = 'ocupado' then
    new.estado := 'disponible';
  end if;
  return new;
end;
$$;

drop trigger if exists espacios_liberar_sin_ocupante_trg on public.espacios;

create trigger espacios_liberar_sin_ocupante_trg
  before update of ocupante_id, estado on public.espacios
  for each row
  execute function public.espacios_liberar_sin_ocupante();
