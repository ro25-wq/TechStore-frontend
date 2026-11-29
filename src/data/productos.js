import { api, cache } from './api'
export const listarProductos = () => cache.productos
export const obtenerProducto = (id) => cache.productos.find(p => p.id === Number(id))
export const productosCriticos = () => cache.productos.filter(p => p.stock <= p.stockCritico)
function normalizar(datos) {
  return { ...datos, precio: Number(datos.precio), stock: Number(datos.stock), stockCritico: Number(datos.stockCritico), precioOferta: Number(datos.precioOferta || 0) }
}
export async function crearProducto(datos) {
  const p = await api('/productos', { method: 'POST', body: normalizar(datos) })
  cache.productos = [...cache.productos, p]; return p
}
export async function actualizarProducto(id, datos) {
  const p = await api(`/productos/${id}`, { method: 'PUT', body: normalizar({ ...obtenerProducto(id), ...datos }) })
  cache.productos = cache.productos.map(item => item.id === p.id ? p : item); return p
}
export async function eliminarProducto(id) {
  await api(`/productos/${id}`, { method: 'DELETE' })
  cache.productos = cache.productos.filter(p => p.id !== Number(id))
}
