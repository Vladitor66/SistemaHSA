
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { useAuth } from '../../../hooks/useAuth';

import {
  obtenerServiciosHospitalarios,
  registrarPersonal,
  actualizarPersonal,
} from '../api/personalApi';

import type {
  PersonalResumen,
  ServicioHospitalarioResumen,
  CrearPersonalDto,
} from '../types/personal';

interface Props {
  personalInicial?: PersonalResumen;
}

const claseInput =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100';

export default function PersonalForm({
  personalInicial,
}: Props) {

  const { sesion } = useAuth();
  const navigate = useNavigate();

  const esEdicion = Boolean(personalInicial);

  const [servicios, setServicios] =
    useState<ServicioHospitalarioResumen[]>([]);

  const [ci, setCi] = useState(
    personalInicial?.ci ?? ''
  );

  const [nombres, setNombres] = useState(
    personalInicial?.nombres ?? ''
  );

  const [apellidos, setApellidos] = useState(
    personalInicial?.apellidos ?? ''
  );

  const [cargo, setCargo] = useState(
    personalInicial?.cargo ?? ''
  );

  const [especialidad, setEspecialidad] = useState(
    personalInicial?.especialidad ?? ''
  );

  const [idServicio, setIdServicio] = useState(
    personalInicial?.idServicio?.toString() ?? ''
  );

  const [codigoBiometrico, setCodigoBiometrico] = useState(
    personalInicial?.codigoBiometrico ?? ''
  );

  const [cargandoServicios, setCargandoServicios] =
    useState(true);

  const [guardando, setGuardando] = useState(false);

  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function cargarServicios() {
      if (!sesion?.accessToken) {
        setCargandoServicios(false);
        return;
      }

      try {
        const datos = await obtenerServiciosHospitalarios(
          sesion.accessToken,
          controller.signal
        );

        setServicios(datos.filter(s => s.activo));

      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los servicios.'
        );

      } finally {
        if (!controller.signal.aborted) {
          setCargandoServicios(false);
        }
      }
    }

    void cargarServicios();

    return () => controller.abort();
  }, [sesion?.accessToken]);

  async function guardar(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!sesion?.accessToken) {
      setError('La sesión ha expirado.');
      return;
    }

    if (
      !ci.trim() ||
      !nombres.trim() ||
      !apellidos.trim()
    ) {
      setError('Complete los campos obligatorios.');
      return;
    }

    if (idServicio) {
      const servicioValido = servicios.some(
        s => s.idServicio === Number(idServicio)
      );

      if (!servicioValido) {
        setError(
          'El servicio seleccionado no está disponible. Actualice la lista.'
        );
        return;
      }
    }

    const datos: CrearPersonalDto = {
      ci: ci.trim(),
      nombres: nombres.trim(),
      apellidos: apellidos.trim(),
      cargo: cargo.trim() || null,
      especialidad: especialidad.trim() || null,
      idServicio: idServicio
        ? Number(idServicio)
        : null,
      codigoBiometrico:
        codigoBiometrico.trim() || null,
    };

    setGuardando(true);
    setError('');

    try {
      if (personalInicial) {
        await actualizarPersonal(
          personalInicial.idPersonal,
          datos,
          sesion.accessToken
        );
      } else {
        await registrarPersonal(
          datos,
          sesion.accessToken
        );
      }

      navigate('/recursos-humanos', {
        replace: true,
      });

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el trabajador.'
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      <div>
        <button
          type="button"
          onClick={() => navigate('/recursos-humanos')}
          className="mb-4 text-sm font-medium text-blue-700 hover:underline"
        >
          ← Volver a Recursos Humanos
        </button>

        <h1 className="text-3xl font-bold text-slate-800">
          {esEdicion
            ? 'Editar trabajador'
            : 'Registrar trabajador'}
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Información básica del personal del hospital.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={guardar} className="space-y-5">

        {/* DATOS PERSONALES */}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="mb-5 text-lg font-semibold text-slate-800">
            Datos personales
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Carnet de identidad *
              </label>

              <input
                required
                maxLength={20}
                value={ci}
                onChange={e => setCi(e.target.value)}
                className={claseInput}
                placeholder="Ingrese el CI"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Nombres *
              </label>

              <input
                required
                maxLength={100}
                value={nombres}
                onChange={e => setNombres(e.target.value)}
                className={claseInput}
                placeholder="Nombres del trabajador"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Apellidos *
              </label>

              <input
                required
                maxLength={100}
                value={apellidos}
                onChange={e => setApellidos(e.target.value)}
                className={claseInput}
                placeholder="Apellidos del trabajador"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Código biométrico
              </label>

              <input
                maxLength={50}
                value={codigoBiometrico}
                onChange={e => setCodigoBiometrico(e.target.value)}
                className={claseInput}
                placeholder="Opcional"
              />
            </div>

          </div>

        </section>

        {/* INFORMACION LABORAL */}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="mb-5 text-lg font-semibold text-slate-800">
            Información laboral
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Cargo
              </label>

              <input
                maxLength={100}
                value={cargo}
                onChange={e => setCargo(e.target.value)}
                className={claseInput}
                placeholder="Ej. Responsable de almacén"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Especialidad
              </label>

              <input
                maxLength={150}
                value={especialidad}
                onChange={e => setEspecialidad(e.target.value)}
                className={claseInput}
                placeholder="Especialidad profesional"
              />
            </div>

            <div className="sm:col-span-2">

              <label className="mb-2 block text-sm font-medium text-slate-700">
                Servicio hospitalario
              </label>

              <select
                value={idServicio}
                onChange={e => setIdServicio(e.target.value)}
                disabled={cargandoServicios}
                className={claseInput}
              >
                <option value="">
                  Sin servicio asignado
                </option>

                {servicios.map(servicio => (
                  <option
                    key={servicio.idServicio}
                    value={servicio.idServicio}
                  >
                    {servicio.nombreServicio}
                  </option>
                ))}
              </select>

              {cargandoServicios && (
                <p className="mt-2 text-xs text-slate-500">
                  Cargando servicios hospitalarios...
                </p>
              )}

              {!cargandoServicios &&
                servicios.length === 0 && (
                  <p className="mt-2 text-xs text-amber-700">
                    No hay servicios activos registrados.
                    Puede registrar al trabajador sin servicio.
                  </p>
                )}

            </div>

          </div>

        </section>

        {/* CUENTA DE ACCESO */}

        <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">

          <h2 className="font-semibold text-blue-900">
            Cuenta de acceso
          </h2>

          <p className="mt-2 text-sm text-blue-800">
            Registrar al trabajador no crea una cuenta
            automáticamente. El administrador podrá
            gestionar su acceso posteriormente.
          </p>

        </section>

        {/* BOTONES */}

        <div className="flex flex-wrap justify-end gap-3 rounded-xl border border-slate-200 bg-white p-5">

          <button
            type="button"
            disabled={guardando}
            onClick={() => navigate('/recursos-humanos')}
            className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={guardando || cargandoServicios}
            className="rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {guardando
              ? 'Guardando...'
              : esEdicion
                ? 'Guardar cambios'
                : 'Registrar trabajador'}
          </button>

        </div>

      </form>

    </div>
  );
}
