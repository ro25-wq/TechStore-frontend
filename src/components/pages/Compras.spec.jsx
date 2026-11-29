import { act } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../../context/AuthContext'
import { CarritoProvider } from '../../context/CarritoContext'
import { cache } from '../../data/api'
import { montar, escribir } from '../../test/montar'
import Checkout from './Checkout'
import CompraExitosa from './CompraExitosa'
import HistorialCompras from './HistorialCompras'
import PagoError from './PagoError'

const usuario = {
  nombre: 'Ana', apellido: 'Pérez', correo: 'ana@example.test', tipoUsuario: 'cliente',
  direccion: 'Calle 123', region: 'Metropolitana de Santiago', comuna: 'Santiago'
}
const item = { id: 1, nombre: 'Mouse', precio: 1000, cantidad: 1 }
const orden = {
  id: 5, fecha: '2026-10-11T18:00:00Z', estado: 'Pendiente', total: 1000,
  cliente: usuario, direccion: { calle: usuario.direccion, comuna: usuario.comuna, region: usuario.region },
  items: [item]
}

describe('Flujo de compras', () => {
  let vista
  let fetchSimulado
  let ordenesPrevias

  beforeEach(() => {
    ordenesPrevias = cache.ordenes
    sessionStorage.setItem('tech_sesion', JSON.stringify(usuario))
    sessionStorage.setItem('tech_token', 'token-de-prueba')
    localStorage.setItem('tech_carrito', JSON.stringify([item]))
    fetchSimulado = spyOn(window, 'fetch')
  })

  afterEach(() => {
    vista?.desmontar()
    vista = null
    cache.ordenes = ordenesPrevias
    sessionStorage.removeItem('tech_sesion')
    sessionStorage.removeItem('tech_token')
    localStorage.removeItem('tech_carrito')
  })

  async function abrir(path) {
    vista = montar(
      <AuthProvider><CarritoProvider>
        <Routes>
          <Route path="/" element={<Link to={path}>Abrir pantalla</Link>} />
          <Route path="/login" element={<p>Inicio de sesión</p>} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/compra-exitosa/:id" element={<CompraExitosa />} />
          <Route path="/pago-error" element={<PagoError />} />
          <Route path="/mis-compras" element={<HistorialCompras />} />
        </Routes>
      </CarritoProvider></AuthProvider>
    )
    await act(async () => { vista.contenedor.querySelector('a').click() })
    return vista.contenedor
  }

  const responder = (data, status = 200) => new Response(JSON.stringify(data), { status })

  it('muestra los datos de las órdenes del cliente, con la más reciente primero', async () => {
    let completar
    fetchSimulado.and.returnValue(new Promise(resolve => { completar = resolve }))
    const pantalla = await abrir('/mis-compras')
    expect(fetchSimulado).toHaveBeenCalledWith(jasmine.stringContaining('/ordenes/mias'),
      jasmine.objectContaining({ headers: jasmine.objectContaining({ Authorization: 'Bearer token-de-prueba' }) }))
    const reciente = {
      ...orden,
      cliente: { nombre: 'Teresa', apellidos: 'Muñoz Rojas' },
      total: 2500,
      items: [{ ...item, cantidad: 2 }, { id: 2, nombre: 'Cable', cantidad: 1, precio: 500 }]
    }
    await act(async () => { completar(responder([{ ...orden, id: 3 }, reciente])) })
    expect([...pantalla.querySelectorAll('tbody th')].map(celda => celda.textContent)).toEqual(['#5', '#3'])
    const [fecha, monto, comprador, cantidad, detalle, estado] = pantalla.querySelectorAll('tbody tr:first-child td')
    expect(fecha.textContent).toBe(new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium' }).format(new Date(reciente.fecha)))
    expect(monto.querySelector('.precio-actual').textContent).toBe('$' + new Intl.NumberFormat('es-CL').format(reciente.total))
    expect(comprador.textContent).toBe('Teresa Muñoz Rojas')
    expect(cantidad.textContent).toBe('3')
    expect(estado.textContent).toBe('Pendiente')
    const desplegable = detalle.querySelector('details')
    expect(desplegable.open).toBeFalse()
    act(() => desplegable.querySelector('summary').click())
    expect(desplegable.open).toBeTrue()
    expect([...desplegable.querySelectorAll('li')].map(li => li.textContent))
      .toEqual(['Mouse × 2 · $1.000 por unidad', 'Cable × 1 · $500 por unidad'])
  })

  it('muestra carga, error, reintento e historial vacío', async () => {
    let completar
    fetchSimulado.and.returnValues(new Promise(resolve => { completar = resolve }), Promise.resolve(responder([])))
    const pantalla = await abrir('/mis-compras')
    expect(pantalla.querySelector('[role=status]').textContent).toContain('Cargando')
    await act(async () => { completar(responder({}, 500)) })
    expect(pantalla.querySelector('[role=alert]').textContent).toContain('No pudimos cargar')
    await act(async () => { pantalla.querySelector('button').click() })
    expect(pantalla.textContent).toContain('Todavía no tienes pedidos registrados.')
  })

  it('pide iniciar sesión antes de consultar el historial', async () => {
    sessionStorage.removeItem('tech_sesion')
    const pantalla = await abrir('/mis-compras')
    expect(pantalla.textContent).toContain('Inicio de sesión')
    expect(fetchSimulado).not.toHaveBeenCalled()
  })

  it('conserva carrito y formulario tras un rechazo y permite reintentar', async () => {
    fetchSimulado.and.resolveTo(responder({}, 409))
    const pantalla = await abrir('/checkout')
    await act(async () => { pantalla.querySelector('[type=submit]').click() })
    expect(pantalla.textContent).toContain('No pudimos confirmar tu pedido')
    expect(JSON.parse(localStorage.getItem('tech_carrito'))).toEqual([item])
    await act(async () => { pantalla.querySelector('a[href="/checkout"]').click() })
    expect(pantalla.querySelector('#calle').value).toBe(usuario.direccion)
    expect(fetchSimulado.calls.count()).toBe(1)
  })

  it('confirma la orden, vacía el carrito y muestra confetti sin afirmar un cobro', async () => {
    fetchSimulado.and.resolveTo(responder(orden, 201))
    const pantalla = await abrir('/checkout')
    await act(async () => { pantalla.querySelector('[type=submit]').click() })
    const confetti = pantalla.querySelector('.compra-confetti')
    expect(confetti.getAttribute('aria-hidden')).toBe('true')
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const particula = confetti.querySelector('i')
      const [animacion] = particula.getAnimations()
      expect(animacion.animationName).toBe('techstore-confetti')
      animacion.pause()
      animacion.currentTime = 150
      expect(Number(getComputedStyle(particula).opacity)).toBeGreaterThan(0)
      expect(particula.getBoundingClientRect().width).toBeGreaterThan(0)
    }
    expect(pantalla.textContent).toContain('No se realizó ningún cobro')
    expect(pantalla.textContent).toContain('#5')
    expect(JSON.parse(localStorage.getItem('tech_carrito'))).toEqual([])
  })

  it('marca los campos obligatorios y habilita comunas al elegir una región', async () => {
    sessionStorage.setItem('tech_sesion', JSON.stringify({ tipoUsuario: 'cliente' }))
    const pantalla = await abrir('/checkout')
    const comuna = pantalla.querySelector('#comuna')
    expect(comuna.disabled).toBeTrue()

    act(() => pantalla.querySelector('[type=submit]').click())
    expect([...pantalla.querySelectorAll('.is-invalid')].map(campo => campo.id))
      .toEqual(['nombre', 'apellidos', 'correo', 'calle', 'region', 'comuna'])

    escribir(pantalla.querySelector('#correo'), 'correo-invalido')
    act(() => pantalla.querySelector('[type=submit]').click())
    expect(pantalla.textContent).toContain('Ingresa un correo electrónico válido.')

    const region = pantalla.querySelector('#region')
    act(() => {
      region.selectedIndex = 1
      region.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(comuna.disabled).toBeFalse()
    expect(comuna.options.length).toBeGreaterThan(1)
    act(() => {
      comuna.selectedIndex = 1
      comuna.dispatchEvent(new Event('change', { bubbles: true }))
      region.selectedIndex = 2
      region.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(comuna.value).toBe('')
    expect(fetchSimulado).not.toHaveBeenCalled()
  })

  it('solicita autenticación al visitante antes de enviar el pedido', async () => {
    sessionStorage.removeItem('tech_sesion')
    const pantalla = await abrir('/checkout')
    act(() => pantalla.querySelector('[type=submit]').click())
    expect(pantalla.textContent).toContain('Inicio de sesión')
    expect(fetchSimulado).not.toHaveBeenCalled()
  })

  it('dirige al estado de fallo si se intenta comprar con el carrito vacío', async () => {
    localStorage.setItem('tech_carrito', '[]')
    const pantalla = await abrir('/checkout')
    act(() => pantalla.querySelector('[type=submit]').click())
    expect(pantalla.textContent).toContain('Agrega productos al carrito')
    expect(fetchSimulado).not.toHaveBeenCalled()
  })

  it('bloquea otro envío mientras la confirmación está pendiente', async () => {
    let completar
    fetchSimulado.and.returnValue(new Promise(resolve => { completar = resolve }))
    const pantalla = await abrir('/checkout')
    const formulario = pantalla.querySelector('form')
    act(() => {
      formulario.requestSubmit()
      formulario.requestSubmit()
    })
    expect(fetchSimulado).toHaveBeenCalledTimes(1)
    expect(pantalla.querySelector('[type=submit]').disabled).toBeTrue()
    await act(async () => { completar(responder(orden, 201)) })
    expect(pantalla.textContent).toContain('Compra realizada con éxito')
  })

  it('valida la demostración de fallo y luego la muestra sin enviar una orden', async () => {
    const pantalla = await abrir('/checkout')
    const demo = pantalla.querySelector('button[type=button].checkout-boton-movil')
    escribir(pantalla.querySelector('#calle'), '')
    act(() => demo.click())
    expect(pantalla.textContent).toContain('Ingresa tu dirección.')
    escribir(pantalla.querySelector('#calle'), usuario.direccion)
    act(() => demo.click())
    expect(pantalla.textContent).toContain('demostración de un pedido fallido')
    expect(fetchSimulado).not.toHaveBeenCalled()
  })

  it('permite reintentar cuando se abre directamente la pantalla de fallo', async () => {
    const pantalla = await abrir('/pago-error')
    expect(pantalla.textContent).toContain('Tu carrito sigue disponible.')
    act(() => pantalla.querySelector('a[href="/checkout"]').click())
    expect(pantalla.querySelector('#correo').value).toBe(usuario.correo)
  })

  it('muestra la dirección completa e imprime un pedido registrado', async () => {
    cache.ordenes = [{
      ...orden,
      direccion: { ...orden.direccion, departamento: '12B', indicaciones: 'Llamar al llegar' }
    }]
    const imprimir = spyOn(window, 'print')
    const pantalla = await abrir('/compra-exitosa/5')
    expect(pantalla.textContent).toContain('departamento 12B')
    expect(pantalla.textContent).toContain('Llamar al llegar')
    act(() => pantalla.querySelector('button').click())
    expect(imprimir).toHaveBeenCalledTimes(1)
  })

  it('muestra un aviso cuando no existe la orden solicitada', async () => {
    cache.ordenes = []
    const pantalla = await abrir('/compra-exitosa/999')
    expect(pantalla.textContent).toContain('No se encontró la orden')
    expect(pantalla.querySelector('.compra-confetti')).toBeNull()
  })

  it('redirige al personal de tienda sin consultar el historial del cliente', async () => {
    sessionStorage.setItem('tech_sesion', JSON.stringify({ ...usuario, tipoUsuario: 'vendedor' }))
    const pantalla = await abrir('/mis-compras')
    expect(pantalla.textContent).toContain('Abrir pantalla')
    expect(fetchSimulado).not.toHaveBeenCalled()
  })

  it('envía al login si la sesión vence al consultar el historial', async () => {
    let completar
    fetchSimulado.and.returnValue(new Promise(resolve => { completar = resolve }))
    const pantalla = await abrir('/mis-compras')
    await act(async () => { completar(new Response('', { status: 401 })) })
    expect(pantalla.textContent).toContain('Inicio de sesión')
    expect(sessionStorage.getItem('tech_token')).toBeNull()
  })
})
