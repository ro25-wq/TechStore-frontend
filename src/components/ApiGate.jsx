import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { cargarDatos } from '../data/api'
export default function ApiGate({ children }) {
  const { pathname } = useLocation()
  const { usuario } = useAuth()
  const clave = pathname + ':' + (usuario?.run || '')
  const [listo, setListo] = useState('')
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    let activo = true
    cargarDatos().then(() => { if (activo) { setError(''); setListo(clave) } })
      .catch(e => { if (activo) { setError(e.message); setListo('') } })
    return () => { activo = false }
  }, [clave, intento])
  useEffect(() => {
    const fallo = e => setError(e.detail)
    const rechazo = e => { if (e.reason?.techApiError) e.preventDefault() }
    window.addEventListener('tech-api-error', fallo)
    window.addEventListener('unhandledrejection', rechazo)
    return () => {
      window.removeEventListener('tech-api-error', fallo)
      window.removeEventListener('unhandledrejection', rechazo)
    }
  }, [])
  return <>
    {error && <div role="alert" className="alert alert-danger m-3">{error} <button onClick={() => { setError(''); setIntento(i => i + 1) }}>Reintentar</button></div>}
    {listo === clave ? children : <p role="status" className="m-4">{error ? 'Revisa la conexión e intenta nuevamente.' : 'Cargando datos de TechStore…'}</p>}
  </>
}
