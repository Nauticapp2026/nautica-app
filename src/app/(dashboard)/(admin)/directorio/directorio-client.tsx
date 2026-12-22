'use client';

import { useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2, Wrench } from 'lucide-react';

import {
  actualizarServicioAction,
  crearServicioAction,
  eliminarServicioAction,
  setPublicarEnNautishopAction,
  subirImagenServicioAction,
} from '@/app/actions/directorio';
import { EmptyState } from '@/components/shared/empty-state';
import {
  Campo,
  Tarjeta,
  botonPrimario,
  botonSecundario,
  inputCls,
  textareaCls,
  useAccion,
} from '@/components/shared/form-ui';
import { ImagesUploader } from '@/components/shared/images-uploader';
import { Switch } from '@/components/ui/switch';
import { etiquetaCategoriaServicio } from '@/lib/marketplace/publicacion';
import {
  CATEGORIAS_SERVICIO_LISTA,
  MAX_IMAGENES_SERVICIO,
  SERVICIO_VACIO,
  esAstillero,
  validarServicio,
  type ErroresServicio,
  type ServicioInput,
} from '@/lib/marketplace/servicios-club';

export type ServicioFila = ServicioInput & {
  id: string;
  aprobado: boolean;
  publicarEnNautishop: boolean;
};

type Edicion = { id: string | null; valores: ServicioInput };

const botonPeligro =
  'inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60';

export function DirectorioClient({
  servicios,
  embarcacionesActivas,
}: {
  servicios: ServicioFila[];
  embarcacionesActivas: number;
}) {
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const tieneAstillero = servicios.some((s) => esAstillero(s.categoria));

  const nuevo = (categoria = '') =>
    setEdicion({ id: null, valores: { ...SERVICIO_VACIO, categoria } });

  return (
    <div className="space-y-6 p-4 md:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Directorio</h1>
          <p className="page-subtitle mt-1">
            Registrá servicios y tu astillero. Se ven en Contactos de la app, una vez que NauticApp
            los aprueba.
          </p>
        </div>
        {!edicion && (
          <div className="flex flex-wrap gap-2">
            {!tieneAstillero && (
              <button type="button" onClick={() => nuevo('astilleros')} className={botonSecundario}>
                Registrar mi astillero
              </button>
            )}
            <button type="button" onClick={() => nuevo()} className={botonPrimario}>
              <span className="inline-flex items-center gap-1.5">
                <Plus className="h-4 w-4" />
                Agregar servicio
              </span>
            </button>
          </div>
        )}
      </div>

      <p className="text-ink-muted text-sm">
        Lo que cargues queda a tu nombre, igual que si lo cargaras desde tu celular, y lo vas a ver
        también en la app.
      </p>

      {edicion && (
        <FormularioServicio
          key={edicion.id ?? 'nuevo'}
          edicion={edicion}
          tieneOtroAstillero={servicios.some(
            (s) => esAstillero(s.categoria) && s.id !== edicion.id,
          )}
          onCancelar={() => setEdicion(null)}
          onGuardado={() => setEdicion(null)}
        />
      )}

      {servicios.length === 0 && !edicion ? (
        <div className="rounded-card shadow-marea bg-white">
          <EmptyState
            icon={<Wrench className="h-7 w-7 opacity-40" />}
            text="Todavía no registraste ningún servicio."
            description="Agregá el primero con el botón de arriba."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {servicios.map((s) => (
            <TarjetaServicio
              key={s.id}
              s={s}
              embarcacionesActivas={embarcacionesActivas}
              deshabilitado={edicion !== null}
              onEditar={() =>
                setEdicion({
                  id: s.id,
                  valores: {
                    nombreServicio: s.nombreServicio,
                    categoria: s.categoria,
                    proveedorEmpresa: s.proveedorEmpresa,
                    telefono: s.telefono,
                    email: s.email,
                    precioHora: s.precioHora,
                    zona: s.zona,
                    horarios: s.horarios,
                    descripcion: s.descripcion,
                    imagenUrls: s.imagenUrls,
                  },
                })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TarjetaServicio({
  s,
  embarcacionesActivas,
  deshabilitado,
  onEditar,
}: {
  s: ServicioFila;
  embarcacionesActivas: number;
  deshabilitado: boolean;
  onEditar: () => void;
}) {
  const { pending, ejecutar } = useAccion();
  const [confirmando, setConfirmando] = useState(false);
  const astillero = esAstillero(s.categoria);

  return (
    <section className="rounded-card shadow-marea bg-white p-4 md:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-4">
          <div className="bg-foam h-20 w-20 shrink-0 overflow-hidden rounded-[12px]">
            {s.imagenUrls[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.imagenUrls[0]} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-ink truncate text-base font-bold">{s.nombreServicio}</h2>
              <span className="bg-teal-tint text-primary rounded-full px-2.5 py-1 text-xs font-semibold">
                {etiquetaCategoriaServicio(s.categoria)}
              </span>
              {s.aprobado ? (
                <span className="bg-success-bg text-success rounded-full px-2.5 py-1 text-xs font-semibold">
                  Aprobado
                </span>
              ) : (
                <span className="bg-warning-bg text-warning rounded-full px-2.5 py-1 text-xs font-semibold">
                  En revisión
                </span>
              )}
            </div>
            <p className="text-ink-muted mt-1 text-sm">
              {astillero ? 'WhatsApp' : 'Tel.'} {s.telefono}
              {s.zona ? ` · ${s.zona}` : ''}
            </p>
            {!astillero && s.proveedorEmpresa && (
              <p className="text-ink-muted text-sm">{s.proveedorEmpresa}</p>
            )}
            {!s.aprobado && (
              <p className="text-ink-muted mt-1 text-xs">
                Todavía no se ve en la app: lo tiene que aprobar NauticApp.
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {s.aprobado && (
            <a
              href={`/negocio/${s.id}`}
              target="_blank"
              rel="noreferrer"
              className={`${botonSecundario} inline-flex items-center gap-1.5`}
            >
              <ExternalLink className="h-4 w-4" />
              Ver perfil
            </a>
          )}
          <button
            type="button"
            onClick={onEditar}
            disabled={pending || deshabilitado}
            className={`${botonSecundario} inline-flex items-center gap-1.5`}
          >
            <Pencil className="h-4 w-4" />
            Editar
          </button>
          {!confirmando && (
            <button
              type="button"
              onClick={() => setConfirmando(true)}
              disabled={pending || deshabilitado}
              className={botonPeligro}
            >
              <Trash2 className="h-4 w-4" />
              Eliminar
            </button>
          )}
        </div>
      </div>

      {confirmando && (
        <div className="bg-foam mt-4 flex flex-col gap-3 rounded-[12px] p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink text-sm">
            ¿Eliminar &quot;{s.nombreServicio}&quot;?{' '}
            {astillero
              ? 'Tus embarcaciones publicadas pasan a figurar como de dueño directo. '
              : ''}
            No se puede deshacer.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmando(false)}
              className={botonSecundario}
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                ejecutar(
                  () => eliminarServicioAction(s.id),
                  'Servicio eliminado.',
                  () => setConfirmando(false),
                )
              }
              className={botonPeligro}
            >
              Sí, eliminar
            </button>
          </div>
        </div>
      )}

      {astillero && (
        <div className="border-line-faint mt-4 flex items-start justify-between gap-4 border-t pt-4">
          <div>
            <p className="text-ink text-sm font-semibold">
              Publicar mis embarcaciones también en NautiShop
            </p>
            <p className="text-ink-muted mt-0.5 text-xs">
              {s.publicarEnNautishop
                ? 'Encendido: tus embarcaciones se ven en tu perfil y también en NautiShop.'
                : 'Apagado: tus embarcaciones se ven solo en el perfil de tu astillero.'}{' '}
              {embarcacionesActivas > 0
                ? `Tenés ${embarcacionesActivas} activa${embarcacionesActivas === 1 ? '' : 's'}.`
                : 'Las embarcaciones se publican desde NautiShop o desde la app.'}
            </p>
          </div>
          <Switch
            checked={s.publicarEnNautishop}
            disabled={pending}
            aria-label="Publicar mis embarcaciones también en NautiShop"
            onCheckedChange={(valor) =>
              ejecutar(
                () => setPublicarEnNautishopAction(s.id, valor),
                valor
                  ? 'Tus embarcaciones también salen en NautiShop.'
                  : 'Se ven solo en tu perfil.',
              )
            }
          />
        </div>
      )}
    </section>
  );
}

function FormularioServicio({
  edicion,
  tieneOtroAstillero,
  onCancelar,
  onGuardado,
}: {
  edicion: Edicion;
  tieneOtroAstillero: boolean;
  onCancelar: () => void;
  onGuardado: () => void;
}) {
  const { pending, ejecutar } = useAccion();
  const [v, setV] = useState<ServicioInput>(edicion.valores);
  const [errores, setErrores] = useState<ErroresServicio>({});
  const esNuevo = edicion.id === null;
  const astillero = esAstillero(v.categoria);

  // Un servicio no puede pasar a astillero ni dejar de serlo una vez creado (la
  // acción del servidor también lo rechaza): se bloquea el cambio en el selector.
  const categoriaFija = !esNuevo && esAstillero(edicion.valores.categoria);
  const opcionesCategoria = CATEGORIAS_SERVICIO_LISTA.filter((c) =>
    esNuevo
      ? !(esAstillero(c.value) && tieneOtroAstillero)
      : esAstillero(c.value) === categoriaFija,
  );

  const set = <K extends keyof ServicioInput>(k: K, valor: ServicioInput[K]) =>
    setV((prev) => ({ ...prev, [k]: valor }));

  const subirImagen = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return subirImagenServicioAction(fd);
  };

  const guardar = () => {
    const errs = validarServicio(v);
    setErrores(errs);
    if (Object.keys(errs).length > 0) return;
    ejecutar(
      () => (edicion.id ? actualizarServicioAction(edicion.id, v) : crearServicioAction(v)),
      esNuevo
        ? astillero
          ? 'Astillero enviado: queda en revisión.'
          : 'Servicio enviado: queda en revisión.'
        : 'Cambios guardados.',
      onGuardado,
    );
  };

  const error = (k: keyof ServicioInput) =>
    errores[k] ? <p className="text-danger mt-1 text-xs">{errores[k]}</p> : null;

  return (
    <Tarjeta
      titulo={
        esNuevo
          ? astillero
            ? 'Registrar mi astillero'
            : 'Agregar servicio'
          : astillero
            ? 'Editar astillero'
            : 'Editar servicio'
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Campo label={astillero ? 'Nombre del astillero' : 'Nombre del servicio'} requerido>
          <input
            className={inputCls}
            value={v.nombreServicio}
            onChange={(e) => set('nombreServicio', e.target.value)}
            maxLength={120}
            placeholder={astillero ? 'Ej: Astillero del Delta' : 'Ej: Servicio de Mecánica Naval'}
          />
          {error('nombreServicio')}
        </Campo>

        <Campo
          label="Categoría"
          requerido
          ayuda={categoriaFija ? 'Un astillero no puede cambiar de categoría.' : undefined}
        >
          <select
            className={inputCls}
            value={v.categoria}
            disabled={categoriaFija}
            onChange={(e) => set('categoria', e.target.value)}
          >
            <option value="">Seleccioná una categoría</option>
            {opcionesCategoria.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          {error('categoria')}
        </Campo>

        {!astillero && (
          <Campo label="Proveedor / Empresa" requerido>
            <input
              className={inputCls}
              value={v.proveedorEmpresa}
              onChange={(e) => set('proveedorEmpresa', e.target.value)}
              maxLength={120}
              placeholder="Nombre del proveedor"
            />
            {error('proveedorEmpresa')}
          </Campo>
        )}

        <Campo label={astillero ? 'WhatsApp' : 'Teléfono'} requerido>
          <input
            className={inputCls}
            value={v.telefono}
            onChange={(e) => set('telefono', e.target.value)}
            maxLength={40}
            placeholder={astillero ? '+54 9 11 1234-5678' : '+54 11 1234-5678'}
            inputMode="tel"
          />
          {error('telefono')}
        </Campo>

        <Campo label="Email">
          <input
            className={inputCls}
            value={v.email}
            onChange={(e) => set('email', e.target.value)}
            maxLength={160}
            placeholder="contacto@ejemplo.com"
            inputMode="email"
          />
          {error('email')}
        </Campo>

        {!astillero && (
          <Campo label="Precio por hora (opcional)">
            <input
              className={inputCls}
              value={v.precioHora}
              onChange={(e) => set('precioHora', e.target.value)}
              maxLength={20}
              placeholder="Ej: 3500"
              inputMode="decimal"
            />
            {error('precioHora')}
          </Campo>
        )}

        <Campo
          label="Ubicación (opcional)"
          ayuda="Cargá la dirección exacta o la zona, para que el cliente pueda llegar."
          className={astillero ? undefined : 'md:col-span-2'}
        >
          <input
            className={inputCls}
            value={v.zona}
            onChange={(e) => set('zona', e.target.value)}
            maxLength={200}
            placeholder="Ej: Río Luján 400, Tigre"
          />
        </Campo>

        {astillero && (
          <Campo label="Horarios (opcional)">
            <input
              className={inputCls}
              value={v.horarios}
              onChange={(e) => set('horarios', e.target.value)}
              maxLength={300}
              placeholder="Ej: Lun a Vie 9:00 - 18:00, Sáb 9:00 - 13:00"
            />
          </Campo>
        )}

        <Campo label="Descripción" className="md:col-span-2">
          <textarea
            className={textareaCls}
            value={v.descripcion}
            onChange={(e) => set('descripcion', e.target.value)}
            maxLength={2000}
            placeholder={
              astillero
                ? 'Contá qué fabrica o vende tu astillero...'
                : 'Descripción del servicio...'
            }
          />
        </Campo>

        <Campo
          label={astillero ? 'Fotos del astillero (opcional)' : 'Fotos del negocio (opcional)'}
          ayuda="Mostrá tu local, tus trabajos o tus embarcaciones. La primera foto es la portada del perfil."
          className="md:col-span-2"
        >
          <ImagesUploader
            urls={v.imagenUrls}
            onChange={(urls) => set('imagenUrls', urls)}
            upload={subirImagen}
            onError={(msg) => setErrores((prev) => ({ ...prev, imagenUrls: msg }))}
            max={MAX_IMAGENES_SERVICIO}
          />
          {error('imagenUrls')}
        </Campo>
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancelar} disabled={pending} className={botonSecundario}>
          Cancelar
        </button>
        <button type="button" onClick={guardar} disabled={pending} className={botonPrimario}>
          {pending ? 'Guardando…' : esNuevo ? 'Enviar' : 'Guardar cambios'}
        </button>
      </div>
    </Tarjeta>
  );
}
