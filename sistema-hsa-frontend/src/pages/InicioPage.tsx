import { Link } from 'react-router';
import { useAuth } from '../hooks/useAuth';

const modulos = [
  {
    nombre: 'Activos Fijos',
    descripcion:
      'Gestión de activos, asignaciones, traslados, mantenimientos y bajas.',
    ruta: '/activos-fijos',
    sigla: 'AF',
    color: 'bg-blue-100 text-blue-800',
  },
  {
    nombre: 'Recursos Humanos',
    descripcion:
      'Gestión del personal, asistencia, horarios y turnos.',
    ruta: '/recursos-humanos',
    sigla: 'RH',
    color: 'bg-emerald-100 text-emerald-800',
  },
  {
    nombre: 'Laboratorio',
    descripcion:
      'Gestión de muestras, exámenes y resultados de laboratorio.',
    ruta: '/laboratorio',
    sigla: 'LB',
    color: 'bg-violet-100 text-violet-800',
  },
];

export default function InicioPage() {

  const { sesion } = useAuth();

  return (
    <div className="space-y-8">

      {/* BIENVENIDA */}

      <section>

        <h1 className="text-3xl font-bold text-slate-800">
          Panel principal
        </h1>

        <p className="mt-2 text-slate-500">
          Bienvenido, {sesion?.nombreUsuario}.
        </p>

      </section>

      {/* MODULOS DEL SISTEMA */}

      <section>

        <h2 className="mb-4 text-xl font-semibold text-slate-800">
          Módulos del sistema
        </h2>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

          {modulos.map((modulo) => (

            <Link
              key={modulo.ruta}
              to={modulo.ruta}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >

              <div
                className={`mb-4 flex h-14 w-14 items-center justify-center rounded-xl text-xl font-bold ${modulo.color}`}
              >
                {modulo.sigla}
              </div>

              <h3 className="text-xl font-bold text-slate-800">
                {modulo.nombre}
              </h3>

              <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-500">
                {modulo.descripcion}
              </p>

              <p className="mt-5 font-semibold text-blue-700">
                Ingresar al módulo →
              </p>

            </Link>

          ))}

        </div>

      </section>

    </div>
  );
}