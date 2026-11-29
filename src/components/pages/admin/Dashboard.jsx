
import { useEffect, useRef } from 'react'
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart,
  Legend, LinearScale, PieController, Tooltip
} from 'chart.js'
import { Link } from 'react-router-dom'
import { listarProductos, productosCriticos } from '../../../data/productos'
import { listarUsuarios } from '../../../data/usuarios'
import { listarOrdenes } from '../../../data/ordenes'
import { formatearPrecio } from '../../../utils/formato'

Chart.register(
  ArcElement, BarController, BarElement, CategoryScale,
  Legend, LinearScale, PieController, Tooltip
)

const morado = '#59208f'
const coloresEstados = [morado, '#8b48b9', '#ba86d3', '#dac0ed', '#382052', '#a93f87']
const formatoMes = new Intl.DateTimeFormat('es-CL', {
  month: 'short', year: 'numeric', timeZone: 'UTC'
})

function GraficoReporte({ titulo, mensajeVacio, tipo, etiquetas, serie, opciones, altura = 280 }) {
  const canvas = useRef(null)

  useEffect(() => {
    if (!canvas.current) return

    const grafico = new Chart(canvas.current, {
      type: tipo,
      data: { labels: etiquetas, datasets: [serie] },
      options: { responsive: true, maintainAspectRatio: false, ...opciones }
    })

    return () => grafico.destroy()
  }, [tipo, etiquetas, serie, opciones])

  return (
    <div className="bg-white h-100 p-3 p-md-4 rounded-4">
      <h3 className="h5 mb-3" style={{ color: morado }}>{titulo}</h3>
      {etiquetas.length > 0 ? (
        <div className="overflow-auto" style={{ maxHeight: 480 }}>
          <div className="position-relative" style={{ height: altura }}>
            <canvas ref={canvas} role="img" aria-label={titulo} />
          </div>
        </div>
      ) : (
        <p className="mb-0">{mensajeVacio}</p>
      )}
    </div>
  )
}

export default function Dashboard() {

  // Obtenemos la información de TechStore
  const productos = listarProductos()
  const usuarios = listarUsuarios()
  const ordenes = listarOrdenes()
  const criticos = productosCriticos()

  // Sumamos el total de las órdenes registradas
  const totalVentas = ordenes.reduce(
    (suma, orden) => suma + Number(orden.total || 0),
    0
  )

  // Mostramos las últimas cinco órdenes
  const ultimasOrdenes = ordenes.slice(-5).reverse()

  const ventasPorMes = new Map()
  const ordenesPorEstado = new Map()

  for (const orden of ordenes) {
    const estado = orden.estado?.trim() || 'Sin estado'
    ordenesPorEstado.set(estado, (ordenesPorEstado.get(estado) ?? 0) + 1)

    // Conservamos el mes informado por la API aunque la fecha incluya una zona horaria.
    const mes = /^\d{4}-(?:0[1-9]|1[0-2])(?=-|$)/.exec(orden.fecha)?.[0]
    const total = Number(orden.total)
    if (mes && orden.total != null && Number.isFinite(total)) {
      ventasPorMes.set(mes, (ventasPorMes.get(mes) ?? 0) + total)
    }
  }

  const meses = [...ventasPorMes.keys()].sort()
  const estados = [...ordenesPorEstado.keys()].sort()

  // Información de las tarjetas
  const tarjetas = [
    {
      titulo: 'Productos',
      valor: productos.length,
      ruta: '/admin/productos'
    },
    {
      titulo: 'Usuarios',
      valor: usuarios.length,
      ruta: '/admin/usuarios'
    },
    {
      titulo: 'Órdenes',
      valor: ordenes.length,
      ruta: '/admin/ordenes'
    },
    {
      titulo: 'Ventas registradas',
      valor: formatearPrecio(totalVentas),
      ruta: '/admin/ordenes'
    }
  ]

  return (
    <section
      className="container"
      style={{
        width: '95%',
        maxWidth: '1200px',
        margin: '30px auto',
        padding: '30px',
        backgroundColor: '#f4eef9',
        borderRadius: '25px'
      }}
    >
      <h2>Panel de administración</h2>
      <p>Bienvenido al resumen general de TechStore.</p>

      {/* TARJETAS DE RESUMEN */}
      <div className="row g-3 mt-3">
        {tarjetas.map((tarjeta) => (
          <div
            className="col-12 col-md-6 col-lg-3"
            key={tarjeta.titulo}
          >
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '18px',
                padding: '22px',
                height: '100%'
              }}
            >
              <p>{tarjeta.titulo}</p>

              <h3 style={{ color: '#59208f' }}>
                {tarjeta.valor}
              </h3>

              <Link to={tarjeta.ruta}>
                Ver detalle
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* INFORMACIÓN ADICIONAL */}
      <div className="row g-3 mt-3">

        {/* STOCK CRÍTICO */}
        <div className="col-12 col-md-6">
          <div
            style={{
              backgroundColor: 'white',
              padding: '25px',
              borderRadius: '18px',
              height: '100%'
            }}
          >
            <h3>Productos con stock crítico</h3>

            {criticos.length === 0 ? (
              <p>No hay productos con stock crítico.</p>
            ) : (
              <ul>
                {criticos.map((producto) => (
                  <li key={producto.id}>
                    {producto.nombre} — Stock: {producto.stock}
                  </li>
                ))}
              </ul>
            )}

            <Link to="/admin/productos">
              Administrar productos
            </Link>
          </div>
        </div>

        {/* ÚLTIMAS ÓRDENES */}
        <div className="col-12 col-md-6">
          <div
            style={{
              backgroundColor: 'white',
              padding: '25px',
              borderRadius: '18px',
              height: '100%'
            }}
          >
            <h3>Últimas órdenes</h3>

            {ultimasOrdenes.length === 0 ? (
              <p>Todavía no hay compras registradas.</p>
            ) : (
              <ul>
                {ultimasOrdenes.map((orden) => (
                  <li key={orden.id}>
                    <Link to={`/admin/ordenes/${orden.id}`}>
                      Orden #{orden.id}
                    </Link>
                    {' — '}
                    {formatearPrecio(orden.total)}
                    {' — '}
                    {orden.estado}
                  </li>
                ))}
              </ul>
            )}

            <Link to="/admin/ordenes">
              Ver todas las órdenes
            </Link>
          </div>
        </div>

      </div>
      <section className="mt-4" aria-labelledby="reportes-dashboard">
        <h3 id="reportes-dashboard">Reportes gráficos</h3>
        <div className="row g-3">
          <div className="col-12 col-lg-6">
            <GraficoReporte
              titulo="Ventas por mes"
              mensajeVacio="No hay ventas con fecha registrada para mostrar."
              tipo="bar"
              etiquetas={meses.map((mes) => formatoMes.format(new Date(`${mes}-01T00:00:00Z`)))}
              serie={{
                label: 'Ventas en CLP',
                data: meses.map((mes) => ventasPorMes.get(mes)),
                backgroundColor: morado
              }}
              opciones={{
                plugins: {
                  legend: { display: false },
                  tooltip: { callbacks: { label: ({ parsed }) => formatearPrecio(parsed.y) } }
                },
                scales: { y: { beginAtZero: true, ticks: { callback: formatearPrecio } } }
              }}
            />
          </div>
          <div className="col-12 col-lg-6">
            <GraficoReporte
              titulo="Órdenes por estado"
              mensajeVacio="No hay órdenes registradas."
              tipo="pie"
              etiquetas={estados}
              serie={{
                label: 'Órdenes',
                data: estados.map((estado) => ordenesPorEstado.get(estado)),
                backgroundColor: estados.map((_, indice) => coloresEstados[indice % coloresEstados.length])
              }}
              opciones={{ plugins: { legend: { position: 'bottom' } } }}
            />
          </div>
          <div className="col-12">
            <GraficoReporte
              titulo="Stock por producto"
              mensajeVacio="No hay productos registrados."
              tipo="bar"
              etiquetas={productos.map((producto) => producto.nombre)}
              serie={{
                label: 'Unidades en stock',
                data: productos.map((producto) => producto.stock),
                backgroundColor: morado
              }}
              opciones={{
                indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: {
                  x: { beginAtZero: true, ticks: { precision: 0 } },
                  y: { ticks: { autoSkip: false } }
                }
              }}
              altura={Math.max(240, productos.length * 30 + 32)}
            />
          </div>
        </div>
      </section>
    </section>
  )
}
