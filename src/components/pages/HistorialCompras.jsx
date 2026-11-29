import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { consultarMisOrdenes } from '../../data/ordenes'
import Price from '../atoms/Price'
import { formatearPrecio } from '../../utils/formato'

const formatoFecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium' })

function OrdenesCliente() {
  const [ordenes, setOrdenes] = useState(null)
  const [error, setError] = useState(false)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    consultarMisOrdenes().then(
      datos => { if (vigente) setOrdenes(datos) },
      () => { if (vigente) setError(true) }
    )
    return () => { vigente = false }
  }, [intento])

  if (error) {
    return (
      <>
        <p role="alert">No pudimos cargar tus compras.</p>
        <button className="compra-exitosa-boton-secundario" onClick={() => {
          setError(false)
          setIntento(valor => valor + 1)
        }}>Reintentar</button>
      </>
    )
  }
  if (ordenes === null) return <p role="status">Cargando tus compras…</p>
  if (ordenes.length === 0) return <p>Todavía no tienes pedidos registrados.</p>

  return (
    <div className="table-responsive">
      <table className="table compra-exitosa-tabla">
        <thead>
          <tr>
            <th scope="col">Orden</th>
            <th scope="col">Fecha</th>
            <th scope="col">Monto</th>
            <th scope="col">Comprador</th>
            <th scope="col">Cantidad</th>
            <th scope="col">Detalle</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {[...ordenes].sort((a, b) => b.id - a.id).map(orden => (
            <tr key={orden.id}>
              <th scope="row">#{orden.id}</th>
              <td>{formatoFecha.format(new Date(orden.fecha))}</td>
              <td><Price valor={orden.total} /></td>
              <td>{[orden.cliente.nombre, orden.cliente.apellidos].join(' ').trim()}</td>
              <td>{orden.items.reduce((cantidad, item) => cantidad + item.cantidad, 0)}</td>
              <td>
                <details>
                  <summary>Ver detalle de la orden #{orden.id}</summary>
                  <ul className="mb-0">
                    {orden.items.map(item => (
                      <li key={item.id}>
                        {item.nombre} × {item.cantidad} · {formatearPrecio(item.precio)} por unidad
                      </li>
                    ))}
                  </ul>
                </details>
              </td>
              <td><span className="compra-exitosa-estado">{orden.estado}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function HistorialCompras() {
  const { usuario } = useAuth()
  if (!usuario) return <Navigate to="/login" replace />
  if (usuario.tipoUsuario !== 'cliente') return <Navigate to="/" replace />

  return (
    <section className="compra-exitosa-contenedor">
      <div className="compra-exitosa-tarjeta">
        <h2>Mis compras</h2>
        <OrdenesCliente key={usuario.correo} />
        <Link className="compra-exitosa-boton" to="/productos">Ver productos</Link>
      </div>
    </section>
  )
}
