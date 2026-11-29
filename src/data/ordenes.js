import { api, cache } from './api'
export const consultarMisOrdenes = () => api('/ordenes/mias')
export const listarOrdenes = () => cache.ordenes
export const obtenerOrden = id => cache.ordenes.find(o => o.id === Number(id))
export async function crearOrden(datos) {
  const orden = await api('/ordenes', { method: 'POST', body: {
    cliente: datos.cliente, direccion: datos.direccion,
    items: datos.items.map(i => ({ id: i.id, cantidad: i.cantidad })),
  } })
  cache.ordenes = [...cache.ordenes, orden]; return orden
}
