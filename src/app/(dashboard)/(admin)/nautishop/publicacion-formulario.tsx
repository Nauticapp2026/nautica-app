'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, Ship } from 'lucide-react';
import { toast } from 'sonner';

import {
  actualizarPublicacionAction,
  crearPublicacionAction,
  subirImagenPublicacionAction,
} from '@/app/actions/nautishop';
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
import {
  getSubtipoLabel,
  papelesAlDiaEmbarcacion,
  papelesAlDiaPropiedad,
  type BloqueDef,
  type CampoDef,
} from '@/lib/marketplace/config-publicacion';
import type { MiAstillero } from '@/lib/marketplace/mi-astillero';
import type { TipoPublicacion } from '@/lib/marketplace/publicacion';
import {
  CATEGORIAS,
  MAX_DESCRIPCION,
  MAX_IMAGENES_PUBLICACION,
  MAX_TITULO,
  MONEDAS,
  PERIODOS_ALQUILER,
  TIPOS_OPERACION,
  ZONAS,
  bloquesDe,
  camposPapeles,
  campoVisible,
  esAlquiler,
  formatPrecioInput,
  limpiarDecimal,
  opcionesSeleccion,
  validarPublicacion,
  type PublicacionForm,
  type TipoOperacion,
  type ValoresDinamicos,
  type VendedorElegible,
} from '@/lib/marketplace/publicar';

// Formulario de alta y edición de una publicación de NautiShop (embarcación o propiedad). Es la
// versión web de las pantallas `marketplace/*/crear.tsx` de la app: las cinco etapas (tipo, lo
// básico, fotos, detalles, contacto) quedan como cinco bloques en una sola página, con las mismas
// reglas y los mismos textos. Las categorías y los campos salen de la config copiada de la app.

const pill = (activa: boolean, fuerte = false) =>
  `rounded-full border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
    activa
      ? fuerte
        ? 'bg-primary border-primary text-white'
        : 'bg-deep border-deep text-white'
      : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
  }`;

function Pill({
  label,
  activa,
  onClick,
  fuerte,
  disabled,
}: {
  label: string;
  activa: boolean;
  onClick: () => void;
  fuerte?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={activa}
      disabled={disabled}
      onClick={onClick}
      className={pill(activa, fuerte)}
    >
      {label}
    </button>
  );
}

export function PublicacionFormulario({
  tipo,
  id,
  inicial,
  astillero,
}: {
  tipo: TipoPublicacion;
  /** null = publicación nueva. */
  id: string | null;
  inicial: PublicacionForm;
  astillero: MiAstillero | null;
}) {
  const router = useRouter();
  const { pending, ejecutar } = useAccion();
  const [f, setF] = useState<PublicacionForm>(inicial);
  const [error, setError] = useState<string | null>(null);
  const [declaro, setDeclaro] = useState(false);
  const esNuevo = id === null;
  const esEmbarcacion = tipo === 'embarcacion';
  const nombreTipo = esEmbarcacion ? 'embarcación' : 'propiedad';

  const categorias = CATEGORIAS[tipo];
  const [categoriaAbierta, setCategoriaAbierta] = useState<string | null>(
    categorias.find((c) => c.subtipos.some((s) => s.value === inicial.subtipo))?.key ?? null,
  );

  const set = <K extends keyof PublicacionForm>(k: K, valor: PublicacionForm[K]) =>
    setF((prev) => ({ ...prev, [k]: valor }));

  const venta = f.tipoOperacion === 'venta';
  const bloques = bloquesDe(tipo, f, astillero !== null);
  const camposDePapeles = camposPapeles(tipo, f);
  const esNueva = esEmbarcacion && venta && f.condicion === 'nueva';
  const opcionesExtra = f.subtipo ? opcionesSeleccion(tipo, f.subtipo) : [];
  const selloPapeles = esEmbarcacion
    ? !esNueva && papelesAlDiaEmbarcacion(f.pap)
    : papelesAlDiaPropiedad(f.pap, f.subtipo || null);

  const elegirSubtipo = (nuevo: string) => {
    if (nuevo === f.subtipo) return;
    const hayDetalles = Object.keys(f.din).length > 0 || f.seleccion.length > 0;
    if (
      f.subtipo &&
      hayDetalles &&
      !window.confirm(
        'Si cambiás el tipo se borran los detalles que cargaste para el tipo anterior (los datos básicos, las fotos y el contacto se conservan). ¿Seguir?',
      )
    ) {
      return;
    }
    setError(null);
    setF((prev) => ({ ...prev, subtipo: nuevo, din: {}, seleccion: [] }));
  };

  const elegirOperacion = (op: TipoOperacion) =>
    setF((prev) => ({
      ...prev,
      tipoOperacion: op,
      // Default de la spec: USD en venta, pesos en alquiler. Solo al crear: al editar no se pisa
      // la moneda que ya tenía.
      moneda: esNuevo ? (op === 'venta' ? 'USD' : 'ARS') : prev.moneda,
    }));

  const alternarSeleccion = (opcion: string) =>
    set(
      'seleccion',
      f.seleccion.includes(opcion)
        ? f.seleccion.filter((x) => x !== opcion)
        : [...f.seleccion, opcion],
    );

  const subirImagen = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return subirImagenPublicacionAction(fd);
  };

  const guardar = () => {
    const err =
      validarPublicacion(tipo, f) ??
      (esNuevo && !declaro ? 'Marcá la declaración para publicar.' : null);
    setError(err);
    if (err) {
      toast.error(err);
      return;
    }
    ejecutar(
      () => (id ? actualizarPublicacionAction(tipo, id, f) : crearPublicacionAction(tipo, f)),
      esNuevo ? 'Publicado: ya está en NautiShop.' : 'Cambios guardados.',
      () => router.push('/nautishop'),
    );
  };

  const subtipoLabel = getSubtipoLabel(categorias, f.subtipo);

  return (
    <div className="space-y-6 p-4 md:p-8">
      <div>
        <Link
          href="/nautishop"
          className="text-ink-muted hover:text-primary mb-2 inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          NautiShop
        </Link>
        <h1 className="page-title">
          {esNuevo ? `Publicar ${nombreTipo}` : `Editar ${nombreTipo}`}
        </h1>
        <p className="page-subtitle mt-1">
          {esNuevo
            ? 'Sale al instante en NautiShop, sin aprobación previa, y dura 90 días.'
            : 'Los cambios se ven enseguida en NautiShop y en la app.'}
        </p>
      </div>

      {/* 1 · El tipo */}
      <Tarjeta
        titulo="1 · El tipo"
        descripcion={
          esNuevo
            ? `Elegí qué ${nombreTipo} publicás.`
            : 'El tipo no se puede cambiar una vez publicada.'
        }
      >
        {esNuevo ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {categorias.map((c) => (
                <Pill
                  key={c.key}
                  label={c.label}
                  activa={categoriaAbierta === c.key}
                  onClick={() => setCategoriaAbierta(c.key)}
                />
              ))}
            </div>
            {categoriaAbierta && (
              <div className="bg-foam flex flex-wrap gap-2 rounded-[12px] p-3">
                {categorias
                  .find((c) => c.key === categoriaAbierta)
                  ?.subtipos.map((s) => (
                    <Pill
                      key={s.value}
                      label={s.label}
                      activa={f.subtipo === s.value}
                      fuerte
                      onClick={() => elegirSubtipo(s.value)}
                    />
                  ))}
              </div>
            )}
            {f.subtipo && (
              <p className="text-ink-muted text-sm">
                Elegiste: <span className="text-ink font-semibold">{subtipoLabel}</span>
              </p>
            )}
          </div>
        ) : (
          <p className="text-ink text-sm font-semibold">{subtipoLabel}</p>
        )}
      </Tarjeta>

      {/* 2 · Lo básico */}
      <Tarjeta titulo="2 · Lo básico">
        <div className="grid gap-5 md:grid-cols-2">
          <Campo label="¿Vendés o alquilás?" className="md:col-span-2">
            <div className="flex flex-wrap gap-2">
              {TIPOS_OPERACION[tipo].map((op) => (
                <Pill
                  key={op.value}
                  label={op.label}
                  activa={f.tipoOperacion === op.value}
                  onClick={() => elegirOperacion(op.value)}
                />
              ))}
            </div>
          </Campo>

          <Campo
            label="Título"
            requerido
            ayuda="Lo primero que se ve en el listado."
            className="md:col-span-2"
          >
            <input
              className={inputCls}
              value={f.titulo}
              onChange={(e) => set('titulo', e.target.value)}
              maxLength={MAX_TITULO}
              placeholder={
                esEmbarcacion
                  ? 'Ej: Lancha Quicksilver 1600 impecable'
                  : 'Ej: Casa en isla con muelle propio'
              }
            />
            <p className="text-ink-muted/85 mt-1 text-right text-xs">
              {f.titulo.length}/{MAX_TITULO}
            </p>
          </Campo>

          <Campo
            label={esAlquiler(f.tipoOperacion) ? 'Precio de alquiler' : 'Precio de venta'}
            className="md:col-span-2"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {MONEDAS.map((m) => (
                  <Pill
                    key={m.value}
                    label={m.label}
                    activa={f.moneda === m.value}
                    onClick={() => set('moneda', m.value)}
                  />
                ))}
              </div>
              {!f.precioConvenir && (
                <input
                  className={`${inputCls} md:max-w-xs`}
                  value={f.precio}
                  onChange={(e) => set('precio', formatPrecioInput(e.target.value))}
                  inputMode="decimal"
                  placeholder={f.moneda === 'USD' ? 'USD 0' : '$ 0'}
                />
              )}
              <div className="flex flex-wrap gap-2">
                <Pill
                  label="Precio a convenir"
                  activa={f.precioConvenir}
                  onClick={() => set('precioConvenir', !f.precioConvenir)}
                />
                {venta && (
                  <Pill
                    label="Acepta permuta"
                    activa={f.permuta}
                    onClick={() => set('permuta', !f.permuta)}
                  />
                )}
                {venta && !esEmbarcacion && (
                  <Pill
                    label="Financiación"
                    activa={f.financiacion}
                    onClick={() => set('financiacion', !f.financiacion)}
                  />
                )}
              </div>
            </div>
          </Campo>

          {esAlquiler(f.tipoOperacion) && (
            <Campo label="Período" className="md:col-span-2">
              <div className="flex flex-wrap gap-2">
                {PERIODOS_ALQUILER.map((p) => (
                  <Pill
                    key={p.value}
                    label={p.label}
                    activa={f.periodoAlquiler === p.value}
                    onClick={() => set('periodoAlquiler', p.value)}
                  />
                ))}
              </div>
            </Campo>
          )}

          {esEmbarcacion && venta && (
            <Campo label="Condición" className="md:col-span-2">
              <div className="flex flex-wrap gap-2">
                <Pill
                  label="Nueva"
                  activa={f.condicion === 'nueva'}
                  onClick={() => set('condicion', f.condicion === 'nueva' ? '' : 'nueva')}
                />
                <Pill
                  label="Usada"
                  activa={f.condicion === 'usada'}
                  onClick={() => set('condicion', f.condicion === 'usada' ? '' : 'usada')}
                />
              </div>
            </Campo>
          )}

          {!esEmbarcacion && (
            <Campo
              label="Expensas por mes, si corresponde (siempre en pesos)"
              className="md:col-span-2"
            >
              <input
                className={`${inputCls} md:max-w-xs`}
                value={f.expensas}
                onChange={(e) => set('expensas', e.target.value.replace(/[^0-9]/g, ''))}
                inputMode="numeric"
                placeholder="Ej: 120000"
              />
            </Campo>
          )}

          <Campo label="Ubicación" requerido className="md:col-span-2">
            <div className="flex flex-wrap gap-2">
              {[...ZONAS[tipo], 'Otra'].map((z) => (
                <Pill
                  key={z}
                  label={z}
                  activa={f.zona === z}
                  onClick={() => set('zona', f.zona === z ? '' : z)}
                />
              ))}
            </div>
          </Campo>

          {f.zona === 'Otra' && (
            <Campo label="¿Qué zona?" requerido>
              <input
                className={inputCls}
                value={f.zonaOtra}
                onChange={(e) => set('zonaOtra', e.target.value)}
                maxLength={100}
                placeholder="Ej: Paraná de las Palmas"
              />
            </Campo>
          )}

          <Campo
            label="Dirección exacta o referencia (opcional)"
            className={f.zona === 'Otra' ? undefined : 'md:col-span-2'}
          >
            <input
              className={inputCls}
              value={f.ubicacion}
              onChange={(e) => set('ubicacion', e.target.value)}
              maxLength={200}
              placeholder="Ej: Río Luján 400, o Guardería Náutica San Fernando"
            />
          </Campo>
        </div>
      </Tarjeta>

      {/* 3 · Las fotos */}
      <Tarjeta
        titulo="3 · Las fotos"
        descripcion="Las fotos son lo que más vende. Se pueden agregar después. La primera es la portada."
      >
        <div className="space-y-4">
          <ImagesUploader
            urls={f.imagenUrls}
            onChange={(urls) => set('imagenUrls', urls)}
            upload={subirImagen}
            onError={(msg) => toast.error(msg)}
            max={MAX_IMAGENES_PUBLICACION}
            portada
          />
          <Campo label="Link de un video (opcional)">
            <input
              className={inputCls}
              value={f.videoUrl}
              onChange={(e) => set('videoUrl', e.target.value)}
              maxLength={300}
              placeholder="Ej: https://youtube.com/..."
            />
          </Campo>
        </div>
      </Tarjeta>

      {/* 4 · Los detalles */}
      <Tarjeta
        titulo="4 · Los detalles"
        descripcion="Todo lo de este bloque es opcional, pero cuanto más completes, mejor se ve la publicación."
      >
        {!f.subtipo ? (
          <p className="text-ink-muted text-sm">Elegí primero el tipo para ver los detalles.</p>
        ) : (
          <div className="space-y-7">
            <BloquesDinamicos
              bloques={bloques}
              valores={f.din}
              operacion={f.tipoOperacion}
              onChange={(key, valor) => set('din', { ...f.din, [key]: valor })}
            />

            {opcionesExtra.length > 0 && (
              <div>
                <h3 className="text-deep mb-3 text-sm font-bold">
                  {esEmbarcacion ? 'Equipamiento' : 'Comodidades'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {opcionesExtra.map((o) => (
                    <Pill
                      key={o}
                      label={o}
                      activa={f.seleccion.includes(o)}
                      onClick={() => alternarSeleccion(o)}
                    />
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-deep text-sm font-bold">
                {esNueva ? 'Garantía y entrega' : esEmbarcacion ? 'Papeles' : 'Documentación'}
              </h3>
              <p className="text-ink-muted mt-0.5 mb-3 text-xs">
                {esNueva
                  ? 'Como es nueva, en vez de los papeles contá qué garantía tiene y en cuánto se entrega.'
                  : esEmbarcacion
                    ? 'Lo que declares acá se muestra en la publicación. Con matrícula, título y libre de deuda aparece el sello «Papeles al día».'
                    : 'Lo que declares acá se muestra en la publicación. Con escritura, impuestos al día y libre de gravámenes aparece el sello «Papeles al día».'}
              </p>
              <BloquesDinamicos
                bloques={[{ titulo: '', campos: camposDePapeles }]}
                valores={f.pap}
                onChange={(key, valor) => set('pap', { ...f.pap, [key]: valor })}
              />
              {selloPapeles && (
                <p className="bg-success-bg text-success mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                  <Check className="h-3.5 w-3.5" />
                  Papeles al día
                </p>
              )}
            </div>

            <Campo label="Descripción">
              <textarea
                className={textareaCls}
                value={f.descripcion}
                onChange={(e) => set('descripcion', e.target.value)}
                maxLength={MAX_DESCRIPCION}
                rows={5}
                placeholder="Contá el estado, el mantenimiento, qué incluye..."
              />
              <p className="text-ink-muted/85 mt-1 text-right text-xs">
                {f.descripcion.length}/{MAX_DESCRIPCION}
              </p>
            </Campo>
          </div>
        )}
      </Tarjeta>

      {/* 5 · Contacto y publicar */}
      <Tarjeta titulo="5 · Contacto" descripcion="¿Cómo te contactan? Con uno alcanza.">
        <div className="space-y-5">
          {esEmbarcacion && (
            <VendedorBloque
              astillero={astillero}
              vendedor={f.vendedor}
              onVendedor={(v) => set('vendedor', v)}
              destacar={f.destacar}
              onDestacar={(v) => set('destacar', v)}
            />
          )}

          <div className="grid gap-4 md:grid-cols-3">
            <Campo label="WhatsApp">
              <input
                className={inputCls}
                value={f.whatsapp}
                onChange={(e) => set('whatsapp', e.target.value)}
                maxLength={40}
                inputMode="tel"
                placeholder="Ej: 11 5555 5555"
              />
            </Campo>
            <Campo label="Teléfono">
              <input
                className={inputCls}
                value={f.telefono}
                onChange={(e) => set('telefono', e.target.value)}
                maxLength={40}
                inputMode="tel"
                placeholder="Ej: 11 5555 5555"
              />
            </Campo>
            <Campo label="Email">
              <input
                className={inputCls}
                value={f.email}
                onChange={(e) => set('email', e.target.value)}
                maxLength={160}
                inputMode="email"
                placeholder="tu@email.com"
              />
            </Campo>
          </div>

          {esNuevo && (
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={declaro}
                onChange={(e) => setDeclaro(e.target.checked)}
                className="accent-primary mt-0.5 h-4 w-4 shrink-0"
              />
              <span className="text-ink text-sm">
                Declaro que la información es veraz y que tengo derecho a{' '}
                {esEmbarcacion ? 'vender o alquilar esta embarcación' : 'publicar esta propiedad'}.
              </span>
            </label>
          )}

          {error && (
            <p role="alert" className="text-danger bg-danger-bg rounded-[12px] px-3 py-2 text-sm">
              {error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <Link href="/nautishop" className={botonSecundario}>
              Cancelar
            </Link>
            <button type="button" onClick={guardar} disabled={pending} className={botonPrimario}>
              {pending ? 'Guardando…' : esNuevo ? 'Publicar' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      </Tarjeta>
    </div>
  );
}

// ── Piezas ──────────────────────────────────────────────────────────────────

function BloquesDinamicos({
  bloques,
  valores,
  operacion,
  onChange,
}: {
  bloques: BloqueDef[];
  valores: ValoresDinamicos;
  operacion?: TipoOperacion;
  onChange: (key: string, valor: unknown) => void;
}) {
  return (
    <div className="space-y-7">
      {bloques.map((b, i) => {
        const visibles = b.campos.filter((c) => campoVisible(c, valores, operacion));
        if (visibles.length === 0) return null;
        return (
          <div key={`${b.titulo}-${i}`}>
            {b.titulo && <h3 className="text-deep mb-3 text-sm font-bold">{b.titulo}</h3>}
            <div className="grid gap-4 md:grid-cols-2">
              {visibles.map((c) => (
                <CampoDinamico key={c.key} campo={c} valores={valores} onChange={onChange} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CampoDinamico({
  campo,
  valores,
  onChange,
}: {
  campo: CampoDef;
  valores: ValoresDinamicos;
  onChange: (key: string, valor: unknown) => void;
}) {
  const v = valores[campo.key];

  if (campo.kind === 'bool') {
    const activo = v === true;
    return (
      <div className="flex items-end">
        <Pill label={campo.label} activa={activo} onClick={() => onChange(campo.key, !activo)} />
      </div>
    );
  }

  if (campo.kind === 'select') {
    return (
      <Campo label={campo.label} className="md:col-span-2">
        <div className="flex flex-wrap gap-2">
          {(campo.options ?? []).map((op) => (
            <Pill
              key={op}
              label={op}
              activa={v === op}
              onClick={() => onChange(campo.key, v === op ? undefined : op)}
            />
          ))}
        </div>
      </Campo>
    );
  }

  if (campo.kind === 'chips') {
    const elegidos = Array.isArray(v) ? (v as string[]) : [];
    return (
      <Campo label={campo.label} className="md:col-span-2">
        <div className="flex flex-wrap gap-2">
          {(campo.options ?? []).map((op) => {
            const activo = elegidos.includes(op);
            return (
              <Pill
                key={op}
                label={op}
                activa={activo}
                onClick={() =>
                  onChange(campo.key, activo ? elegidos.filter((x) => x !== op) : [...elegidos, op])
                }
              />
            );
          })}
        </div>
      </Campo>
    );
  }

  // number / decimal / text
  const texto = typeof v === 'string' ? v : v != null ? String(v) : '';
  return (
    <Campo label={campo.label}>
      <input
        className={inputCls}
        value={texto}
        placeholder={campo.placeholder ?? ''}
        inputMode={
          campo.kind === 'number' ? 'numeric' : campo.kind === 'decimal' ? 'decimal' : undefined
        }
        maxLength={campo.kind === 'text' ? 300 : 20}
        onChange={(e) => {
          const bruto = e.target.value;
          const limpio =
            campo.kind === 'number'
              ? bruto.replace(/[^0-9]/g, '')
              : campo.kind === 'decimal'
                ? limpiarDecimal(bruto)
                : bruto;
          onChange(campo.key, limpio);
        }}
      />
    </Campo>
  );
}

const OPCIONES_VENDEDOR: { value: VendedorElegible; label: string; hint: string }[] = [
  { value: 'dueno', label: 'Dueño directo', hint: 'La embarcación es tuya.' },
  { value: 'broker', label: 'Broker', hint: 'La vendés por cuenta de su dueño.' },
];

/** "Publicás como" (mig mobile 0048). Con astillero registrado no se elige: se asigna solo. */
function VendedorBloque({
  astillero,
  vendedor,
  onVendedor,
  destacar,
  onDestacar,
}: {
  astillero: MiAstillero | null;
  vendedor: VendedorElegible;
  onVendedor: (v: VendedorElegible) => void;
  destacar: boolean;
  onDestacar: (v: boolean) => void;
}) {
  if (astillero) {
    return (
      <div className="space-y-3">
        <div className="bg-foam flex items-start gap-3 rounded-[12px] p-3">
          <Ship className="text-primary mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="text-deep text-sm font-semibold">Astillero · {astillero.nombre}</p>
            <p className="text-ink-muted text-xs">
              {astillero.publicarEnNautishop
                ? 'Se va a ver en el perfil de tu astillero y en NautiShop.'
                : 'Se va a ver en el perfil de tu astillero.'}
            </p>
          </div>
        </div>
        <div className="bg-foam flex items-center justify-between gap-4 rounded-[12px] p-3">
          <div>
            <p className="text-deep text-sm font-semibold">Destacar en mi perfil</p>
            <p className="text-ink-muted text-xs">
              Las destacadas van en el carrusel de arriba del perfil de tu astillero.
            </p>
          </div>
          <Switch
            checked={destacar}
            onCheckedChange={onDestacar}
            aria-label="Destacar en mi perfil"
          />
        </div>
      </div>
    );
  }

  return (
    <Campo label="Publicás como">
      <div className="grid gap-2 sm:grid-cols-2">
        {OPCIONES_VENDEDOR.map((o) => {
          const activo = vendedor === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => onVendedor(o.value)}
              className={`rounded-[12px] border p-3 text-left transition ${
                activo
                  ? 'border-primary bg-teal-wash'
                  : 'border-line-strong hover:bg-teal-wash bg-white'
              }`}
            >
              <span className="text-deep block text-sm font-semibold">{o.label}</span>
              <span className="text-ink-muted block text-xs">{o.hint}</span>
            </button>
          );
        })}
      </div>
    </Campo>
  );
}
