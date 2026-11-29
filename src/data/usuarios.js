import { api, cache } from './api'
export const listarUsuarios = () => cache.usuarios
export const inicializarUsuarios = () => {}
export const buscarUsuarioPorCorreo = correo => [cache.perfil, ...cache.usuarios].find(u => u?.correo === correo?.trim().toLowerCase())
export async function registrarUsuario(datos) {
  await api('/auth/registro', { method: 'POST', body: datos }); return true
}
export async function crearUsuarioAdmin(datos) {
  const u = await api('/usuarios', { method: 'POST', body: datos })
  cache.usuarios = [...cache.usuarios, u]; return true
}
export async function editarUsuario(run, datos) {
  const old = cache.usuarios.find(u => u.run === run)
  const u = await api(`/usuarios/${encodeURIComponent(run)}`, { method: 'PUT', body: { ...old, ...datos } })
  cache.usuarios = cache.usuarios.map(item => item.run === run ? u : item); return true
}
export async function eliminarUsuario(run) {
  await api(`/usuarios/${encodeURIComponent(run)}`, { method: 'DELETE' })
  cache.usuarios = cache.usuarios.filter(u => u.run !== run); return true
}
