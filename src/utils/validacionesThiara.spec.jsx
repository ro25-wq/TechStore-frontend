import { act } from 'react'
import { montar, escribir, boton } from '../test/montar'
import Login from '../components/pages/Login'
import Registro from '../components/pages/Registro'
import { AuthProvider } from '../context/AuthContext'
import { validarRun, validarRegistro, validarLogin, validarContacto } from './validaciones'
import { cache } from '../data/api'
describe('Validaciones y autenticación REST', () => {
  afterEach(() => { sessionStorage.clear(); cache.perfil = null })
  it('valida RUN, campos requeridos y contraseña de ocho caracteres', () => {
    expect(validarRun('123456785')).toBeTrue()
    expect(validarRun('123456789')).toBeFalse()
    expect(validarRegistro({}).nombre).toBeDefined()
    expect(validarRegistro({password:'1234'}).password).toBeDefined()
    expect(validarLogin({correo:'cliente@gmail.com',password:'Cliente2026!'})).toEqual({})
    expect(validarLogin({correo:'correo',password:''}).correo).toBeDefined()
    expect(Object.keys(validarContacto({nombre:'',correo:'',mensaje:''})).length).toBeGreaterThan(0)
  })
  it('login envía credenciales al backend y guarda únicamente el token y perfil', async () => {
    const perfil={run:'123456785',nombre:'Cliente',correo:'cliente@gmail.com',tipoUsuario:'cliente'}
    const solicitud=spyOn(window,'fetch').and.resolveTo({ok:true,status:200,json:async()=>({token:'jwt-prueba',usuario:perfil})})
    const vista=montar(<AuthProvider><Login /></AuthProvider>)
    escribir(vista.contenedor.querySelector('#correo'),'cliente@gmail.com')
    escribir(vista.contenedor.querySelector('#password'),'Cliente2026!')
    await act(async()=>{boton(vista.contenedor,'Iniciar sesión').click()})
    expect(solicitud.calls.mostRecent().args[0]).toContain('/auth/login')
    expect(sessionStorage.getItem('tech_token')).toBe('jwt-prueba')
    expect(JSON.parse(sessionStorage.getItem('tech_sesion')).password).toBeUndefined()
    vista.desmontar()
  })
  it('muestra credenciales rechazadas y no crea sesión', async () => {
    spyOn(window,'fetch').and.resolveTo({ok:false,status:401,json:async()=>({message:'Credenciales incorrectas'})})
    const vista=montar(<AuthProvider><Login /></AuthProvider>)
    escribir(vista.contenedor.querySelector('#correo'),'cliente@gmail.com')
    escribir(vista.contenedor.querySelector('#password'),'Incorrecta2026')
    await act(async()=>{boton(vista.contenedor,'Iniciar sesión').click()})
    expect(vista.contenedor.textContent).toContain('Credenciales incorrectas')
    expect(sessionStorage.getItem('tech_token')).toBeNull()
    vista.desmontar()
  })
  it('registro vacío muestra errores y no envía solicitudes', () => {
    const fetch=spyOn(window,'fetch')
    const vista=montar(<Registro />)
    act(()=>vista.contenedor.querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})))
    expect(fetch).not.toHaveBeenCalled()
    expect(vista.contenedor.textContent).toContain('nombre')
    vista.desmontar()
  })
})

