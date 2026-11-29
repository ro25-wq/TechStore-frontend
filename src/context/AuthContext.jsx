import { createContext, useContext, useEffect, useState } from 'react'
import { limpiarSesion } from '../data/api'
const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('tech_sesion') || 'null') } catch { return null }
  })
  const iniciarSesion = datos => { sessionStorage.setItem('tech_sesion', JSON.stringify(datos)); setUsuario(datos) }
  const cerrarSesion = () => { limpiarSesion(); setUsuario(null) }
  useEffect(() => {
    const expirada = () => { limpiarSesion(); setUsuario(null) }
    window.addEventListener('tech-sesion-expirada', expirada)
    return () => window.removeEventListener('tech-sesion-expirada', expirada)
  }, [])
  return <AuthContext.Provider value={{ usuario, iniciarSesion, cerrarSesion }}>{children}</AuthContext.Provider>
}
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
