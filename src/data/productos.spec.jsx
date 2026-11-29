import { cache } from './api'
import { listarProductos, obtenerProducto, productosCriticos, crearProducto, actualizarProducto, eliminarProducto } from './productos'
describe('Productos conectados a REST', () => {
  beforeEach(() => { cache.productos = [{id: 1, nombre: 'Mouse', precio: 20000, stock: 2, stockCritico: 5}]; sessionStorage.setItem('tech_token', 'token-prueba') })
  afterEach(() => { cache.productos = []; sessionStorage.clear() })
  it('consulta el catálogo cargado y stock crítico', () => {
    expect(listarProductos().length).toBe(1)
    expect(obtenerProducto('1').nombre).toBe('Mouse')
    expect(obtenerProducto(999)).toBeUndefined()
    expect(productosCriticos().length).toBe(1)
  })
  it('crea usando el ID del servidor y envía el token JWT', async () => {
    const fetch = spyOn(window, 'fetch').and.resolveTo({ok: true, status: 201, json: async () => ({id: 42, nombre: 'Teclado'})})
    await crearProducto({nombre: 'Teclado', precio: '10000', stock: '2', stockCritico: '1'})
    expect(obtenerProducto(42).nombre).toBe('Teclado')
    expect(fetch.calls.mostRecent().args[1].headers.Authorization).toBe('Bearer token-prueba')
    expect(JSON.parse(fetch.calls.mostRecent().args[1].body).precio).toBe(10000)
  })
  it('mantiene datos cuando el servidor rechaza una edición', async () => {
    spyOn(window, 'fetch').and.resolveTo({ok: false, status: 403, json: async () => ({message: 'Sin permisos'})})
    await expectAsync(actualizarProducto(1, {nombre: 'Cambio'})).toBeRejectedWithError('Sin permisos')
    expect(obtenerProducto(1).nombre).toBe('Mouse')
  })
  it('elimina del catálogo solo después del HTTP 204', async () => {
    spyOn(window, 'fetch').and.resolveTo({ok: true, status: 204})
    await eliminarProducto(1)
    expect(listarProductos()).toEqual([])
  })
})
