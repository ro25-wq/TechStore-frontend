import { act } from 'react'
import { Route, Routes } from 'react-router-dom'
import Login from '../components/pages/Login'
import { AuthProvider, useAuth } from '../context/AuthContext'
import { api, cache } from '../data/api'
import { boton, escribir, montar } from '../test/montar'

function SesionActual() {
  const { usuario } = useAuth()
  return <p>{usuario?.tipoUsuario ?? 'Sin sesión'}</p>
}

describe('Renovación de acceso por reautenticación', () => {
  const casos = [
    ['administrador', '/admin'],
    ['vendedor', '/admin/productos'],
    ['cliente', '/']
  ]

  for (const [tipoUsuario, destino] of casos) {
    it('descarta el JWT vencido y conserva la nueva sesión de ' + tipoUsuario, async () => {
      const perfil = { run: '1', correo: 'sesion@gmail.com', tipoUsuario }
      const tokenAnterior = sessionStorage.getItem('tech_token')
      const sesionAnterior = sessionStorage.getItem('tech_sesion')
      const cacheAnterior = { ...cache }
      const vistas = []

      try {
        sessionStorage.setItem('tech_token', 'jwt-vencido')
        sessionStorage.setItem('tech_sesion', JSON.stringify(perfil))
        const solicitud = spyOn(window, 'fetch').and.callFake(async url => {
          if (url.endsWith('/auth/login')) {
            return { ok: true, status: 200, json: async () => ({ token: 'jwt-nuevo', usuario: perfil }) }
          }
          return { ok: false, status: 401, json: async () => ({}) }
        })
        const vista = montar(<AuthProvider>
          <SesionActual />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path={destino} element={<h2>Destino {tipoUsuario}</h2>} />
          </Routes>
        </AuthProvider>, '/login')
        vistas.push(vista)

        await act(async () => {
          await expectAsync(api('/auth/me')).toBeRejected()
        })
        expect(vista.contenedor.textContent).toContain('Sin sesión')
        expect(sessionStorage.getItem('tech_token')).toBeNull()
        expect(sessionStorage.getItem('tech_sesion')).toBeNull()

        escribir(vista.contenedor.querySelector('#correo'), perfil.correo)
        escribir(vista.contenedor.querySelector('#password'), 'Ejemplo123!')
        await act(async () => { boton(vista.contenedor, 'Iniciar sesión').click() })
        expect(vista.contenedor.querySelector('h2').textContent).toBe('Destino ' + tipoUsuario)
        expect(solicitud.calls.mostRecent().args[0]).toContain('/auth/login')
        expect(sessionStorage.getItem('tech_token')).toBe('jwt-nuevo')
        expect(JSON.parse(sessionStorage.getItem('tech_sesion'))).toEqual(perfil)

        const recarga = montar(<AuthProvider><SesionActual /></AuthProvider>, destino)
        vistas.push(recarga)
        expect(recarga.contenedor.textContent).toBe(tipoUsuario)
      } finally {
        vistas.reverse().forEach(vista => vista.desmontar())
        if (tokenAnterior === null) sessionStorage.removeItem('tech_token')
        else sessionStorage.setItem('tech_token', tokenAnterior)
        if (sesionAnterior === null) sessionStorage.removeItem('tech_sesion')
        else sessionStorage.setItem('tech_sesion', sesionAnterior)
        Object.assign(cache, cacheAnterior)
      }
    })
  }
})