export const cache = { productos: [], usuarios: [], ordenes: [], perfil: null }
const base = import.meta.env?.VITE_API_URL || 'http://localhost:8080/api/v1'
export function limpiarSesion() {
  sessionStorage.removeItem('tech_token')
  sessionStorage.removeItem('tech_sesion')
  cache.usuarios = []; cache.ordenes = []; cache.perfil = null
}
export async function api(path, options = {}) {
  const token = sessionStorage.getItem('tech_token')
  try {
    const response = await fetch(base + path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    })
    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      if (response.status === 401 && path !== '/auth/login') {
        limpiarSesion()
        window.dispatchEvent(new Event('tech-sesion-expirada'))
      }
      throw new Error(data.message || ({401: 'Inicia sesión para continuar.',403: 'No tienes permisos para esta acción.',409: 'Registro duplicado o stock insuficiente.'}[response.status]) || `Error ${response.status}`)
    }
    return response.status === 204 ? null : response.json()
  } catch (error) {
    window.dispatchEvent(new CustomEvent('tech-api-error', { detail: error.message === 'Failed to fetch' ? 'No se pudo conectar con el backend. Revisa que esté iniciado.' : error.message }))
    error.techApiError = true
    throw error
  }
}
export async function cargarDatos() {
  cache.productos = await api('/productos')
  cache.usuarios = []; cache.ordenes = []; cache.perfil = null
  if (!sessionStorage.getItem('tech_token')) return
  const perfil = await api('/auth/me')
  cache.perfil = perfil
  sessionStorage.setItem('tech_sesion', JSON.stringify(perfil))
  if (perfil.tipoUsuario === 'administrador') cache.usuarios = await api('/usuarios')
  cache.ordenes = await api(perfil.tipoUsuario === 'cliente' ? '/ordenes/mias' : '/ordenes')
}
export async function login(correo, password) {
  const resultado = await api('/auth/login', { method: 'POST', body: { correo, password } })
  sessionStorage.setItem('tech_token', resultado.token)
  sessionStorage.setItem('tech_sesion', JSON.stringify(resultado.usuario))
  return resultado.usuario
}
