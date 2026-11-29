import { act } from 'react'
import { Chart } from 'chart.js'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { CarritoProvider } from './context/CarritoContext'
import { cache } from './data/api'
import { boton, escribir, montar } from './test/montar'

const teclado = { id: 1, nombre: 'Teclado', codigo: 'TEC', categoria: 'computacion', precio: 5000,
  stock: 2, stockCritico: 2, oferta: true, precioOferta: 3500, imagen: '/img/logo.png' }
const audifonos = { ...teclado, id: 2, nombre: 'Audífonos', codigo: 'AUD', categoria: 'audio',
  precio: 3000, stock: 0, oferta: false }
const mouse = { ...teclado, id: 3, nombre: 'Mouse', codigo: 'MOU', categoria: 'accesorios', stock: 5, oferta: false }
const cliente = { run: '123456785', nombre: 'Ana', apellido: 'Pérez', correo: 'ana@gmail.com', tipoUsuario: 'cliente' }
const orden = { id: 42, fecha: '2026-11-01T12:00:00Z', total: 3500, estado: 'Pendiente',
  cliente, direccion: { calle: 'Calle 123', comuna: 'Talca', region: 'Maule', departamento: '2', indicaciones: 'Llamar' },
  items: [{ ...teclado, precio: 3500, cantidad: 1 }] }

describe('Navegación y operaciones de Tech Store', () => {
  let vista
  let anterior

  beforeEach(() => {
    anterior = { ...cache }
    cache.productos = [teclado, audifonos, mouse]
    cache.usuarios = [cliente]
    cache.ordenes = []
    localStorage.removeItem('tech_carrito')
    sessionStorage.removeItem('tech_sesion')
    spyOn(window, 'fetch').and.rejectWith(new Error('Solicitud inesperada'))
  })

  afterEach(() => {
    vista?.desmontar()
    vista = null
    Object.assign(cache, anterior)
    localStorage.removeItem('tech_carrito')
    sessionStorage.removeItem('tech_sesion')
  })

  function abrir(ruta, tipoUsuario) {
    vista?.desmontar()
    if (tipoUsuario) sessionStorage.setItem('tech_sesion', JSON.stringify({ ...cliente, tipoUsuario }))
    vista = montar(<AuthProvider><CarritoProvider><App /></CarritoProvider></AuthProvider>, ruta)
    return vista.contenedor
  }

  const click = element => act(() => element.click())
  const cambiarSeleccion = (select, value) => act(() => {
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })

  it('combina búsqueda y categoría, restaura el catálogo y ofrece una salida al listado vacío', () => {
    const dom = abrir('/productos')
    const campo = dom.querySelector('[placeholder="Buscar producto..."]')
    escribir(campo, ' teclaDO ')
    expect(dom.querySelector('main').textContent).toContain('Teclado')
    expect(dom.querySelector('main').textContent).not.toContain('Mouse')
    cambiarSeleccion(dom.querySelector('main select'), 'audio')
    expect(dom.querySelector('main').textContent).not.toContain('Teclado')
    click(boton(dom, 'Limpiar'))
    expect(campo.value).toBe('')
    expect(dom.querySelector('main').textContent).toContain('Mouse')
  })

  it('respeta límites de cantidad, precio de oferta y total en el carrito', () => {
    const dom = abrir('/productos/1')
    expect(dom.querySelector('main').textContent).toContain('Últimas unidades')
    click(boton(dom, '-'))
    click(boton(dom, '+'))
    click(boton(dom, '+'))
    click(boton(dom, 'Agregar al carrito'))
    expect(dom.querySelector('[role=status]').textContent).toContain('2 unidad')
    click(dom.querySelector('a[href="/carrito"]'))
    expect(dom.querySelector('main').textContent.replace(/\D/g, '')).toContain('7000')
    click(boton(dom, '+'))
    click(boton(dom, '-'))
    click(boton(dom, 'Comprar ahora'))
    expect(dom.querySelector('main h2').textContent).toContain('Finalizar compra')
    expect(window.fetch).not.toHaveBeenCalled()
  })

  it('maneja detalle inexistente, agotado y disponible, y permite quitar una línea del carrito', () => {
    expect(abrir('/productos/999').querySelector('main').textContent).toContain('Producto no encontrado')
    expect(abrir('/productos/2').querySelector('main').textContent).toContain('Producto agotado')
    let dom = abrir('/productos/3')
    expect(dom.querySelector('main').textContent).toContain('Producto disponible')
    click(boton(dom, 'Agregar al carrito'))
    click(dom.querySelector('a[href="/carrito"]'))
    click(boton(dom, 'Eliminar'))
    expect(dom.querySelector('main').textContent).toContain('Tu carrito está vacío')
    dom = abrir('/ofertas')
    expect(dom.querySelector('main').textContent).toContain('Teclado')
    cache.productos = [audifonos]
    expect(abrir('/ofertas').querySelector('main').textContent).toContain('no hay productos en oferta')
  })

  it('protege las rutas y limita al vendedor a productos, órdenes y comprobantes', () => {
    expect(abrir('/admin').querySelector('main').textContent).toContain('Iniciar sesión')
    expect(abrir('/admin', 'cliente').querySelector('main h1')).not.toBeNull()
    const vendedor = abrir('/admin/usuarios', 'vendedor')
    expect(vendedor.querySelector('header h1').textContent).toContain('Panel de vendedor')
    expect(vendedor.querySelector('a[href="/admin/usuarios"]')).toBeNull()
    expect(vendedor.querySelector('main').textContent).toContain('Teclado')
    cache.ordenes = [orden]
    const listado = abrir('/admin/ordenes', 'vendedor')
    click(listado.querySelector('a[href="/admin/ordenes/42"]'))
    expect(listado.querySelector('main').textContent).toContain('Llamar')
  })

  it('muestra el catálogo de administración, filtra stock crítico y permite cancelar el borrado', () => {
    const dom = abrir('/admin/productos', 'administrador')
    click(dom.querySelector('main input[type=checkbox]'))
    expect(dom.querySelector('main').textContent).not.toContain('Mouse')
    const confirmar = spyOn(window, 'confirm').and.returnValue(false)
    click(boton(dom, 'Eliminar'))
    expect(confirmar).toHaveBeenCalledTimes(1)
    expect(window.fetch).not.toHaveBeenCalled()
    expect(dom.querySelector('main').textContent).toContain('Teclado')
  })

  it('muestra reportes vacíos y luego dibuja los tres gráficos con datos de pedidos', () => {
    cache.productos = []
    expect(abrir('/admin', 'administrador').querySelector('main').textContent).toContain('No hay órdenes registradas')
    cache.productos = [teclado]
    cache.ordenes = [orden, { ...orden, id: 43 }, { ...orden, id: 44, fecha: 'desconocida', estado: '', total: null }]
    const dom = abrir('/admin', 'administrador')
    expect([...dom.querySelectorAll('canvas')].map(canvas => canvas.getAttribute('aria-label')))
      .toEqual(['Ventas por mes', 'Órdenes por estado', 'Stock por producto'])
    const graficos = [...dom.querySelectorAll('canvas')].map(canvas => Chart.getChart(canvas))
    expect(graficos.map(grafico => grafico.data.datasets[0].data)).toEqual([[7000], [2, 1], [2]])
    expect(graficos[2].data.labels).toEqual(['Teclado'])
    expect(dom.querySelector('main').textContent).toContain('Orden #44')
  })

  it('permite al administrador buscar usuarios y ofrece detección de resultados vacíos', () => {
    const dom = abrir('/admin/usuarios', 'administrador')
    expect(dom.querySelector('main').textContent).toContain(cliente.correo)
    escribir(dom.querySelector('main input'), 'sin coincidencias')
    expect(dom.querySelector('main').textContent).not.toContain(cliente.correo)
  })

  it('muestra las categorías del catálogo y filtra al seleccionar una', () => {
    const dom = abrir('/categorias')
    expect(dom.querySelector('main').textContent).toContain('Teclado')
    click(boton(dom, 'Audio'))
    expect(dom.querySelector('main').textContent).toContain('Audífonos')
    expect(dom.querySelector('main').textContent).not.toContain('Teclado')
  })
})