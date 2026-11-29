import { validarContacto, validarLogin, validarProducto, validarRegistro, validarRun } from './validaciones'

describe('Validación de datos de la tienda', () => {
  it('exige los datos básicos del producto y admite stock cero', () => {
    expect(Object.keys(validarProducto({}))).toEqual(['codigo', 'nombre', 'precio', 'stock', 'categoria'])
    expect(validarProducto({ codigo: 'TEC', nombre: 'Teclado', precio: 100, stock: 0, categoria: 'audio' })).toEqual({})
  })

  it('valida límites de texto y distingue stock negativo de stock fraccionario', () => {
    const errores = validarProducto({
      codigo: 'A', nombre: 'x'.repeat(101), descripcion: 'x'.repeat(501),
      precio: 'sin precio', stock: -1, stockCritico: -2, categoria: 'audio'
    })
    expect(Object.keys(errores)).toEqual(['codigo', 'nombre', 'descripcion', 'precio', 'stock', 'stockCritico'])
    const fracciones = validarProducto({ codigo: 'TEC', nombre: 'Teclado', precio: 0, stock: 1.5, stockCritico: 2.5, categoria: 'audio' })
    expect(fracciones.precio).toContain('mayor que 0')
    expect(fracciones.stock).toContain('entero')
    expect(fracciones.stockCritico).toContain('entero')
    expect(validarProducto({ codigo: 'TEC', nombre: 'Teclado', precio: 1, stock: 5, stockCritico: 2, categoria: 'audio' })).toEqual({})
  })

  describe('Registro', () => {
    const base = {
      nombre: 'Ana', apellido: 'Pérez', run: '123456785', fechaNacimiento: '1999-07-10',
      correo: 'ana@gmail.com', direccion: 'Calle 123', region: 'Maule', comuna: 'Talca',
      password: 'ejemplo123', confirmarPassword: 'ejemplo123'
    }
    beforeEach(() => jasmine.clock().install().mockDate(new Date(2026, 6, 10)))
    afterEach(() => jasmine.clock().uninstall())

    it('admite los tres dominios de la tienda y valida la edad exacta', () => {
      for (const dominio of ['gmail.com', 'duoc.cl', 'profesor.duoc.cl']) {
        expect(validarRegistro({ ...base, correo: ' ANA@' + dominio.toUpperCase() + ' ', fechaNacimiento: '2008-07-10' })).toEqual({})
      }
      for (const fechaNacimiento of ['2008-07-11', '2008-08-01']) {
        expect(validarRegistro({ ...base, fechaNacimiento }).fechaNacimiento).toContain('18 años')
      }
      for (const fechaNacimiento of ['inválida', '2027-01-01']) {
        expect(validarRegistro({ ...base, fechaNacimiento }).fechaNacimiento).toContain('fecha válida')
      }
    })

    it('distingue formato, largo y dígito verificador del RUN', () => {
      for (const run of ['123', '1234567890']) {
        expect(validarRegistro({ ...base, run }).run).toContain('7 y 9')
      }
      expect(validarRegistro({ ...base, run: '1234567-8' }).run).toContain('sin puntos')
      expect(validarRegistro({ ...base, run: '123456786' }).run).toContain('no es válido')
      expect(validarRun('10000130')).toBeTrue()
      expect(validarRun('1000005K')).toBeTrue()
    })

    it('rechaza límites excedidos, correo mal formado y confirmación diferente', () => {
      const errores = validarRegistro({ ...base, nombre: 'x'.repeat(51), apellido: 'x'.repeat(101),
        direccion: 'x'.repeat(301), correo: 'x'.repeat(95) + '@gmail.com', password: 'x'.repeat(73) })
      expect(Object.keys(errores)).toEqual(['nombre', 'apellido', 'direccion', 'correo', 'password', 'confirmarPassword'])
      for (const correo of ['sin-arroba.com', 'ana@gmail']) {
        expect(validarRegistro({ ...base, correo }).correo).toContain('inválido')
      }
      expect(validarRegistro({ ...base, correo: 'ana@example.org' }).correo).toContain('no permitido')
    })
  })

  it('valida las credenciales antes de enviarlas a la API', () => {
    expect(Object.keys(validarLogin({ correo: ' ', password: '' }))).toEqual(['correo', 'password'])
    for (const correo of ['ana@gmail.com', 'ana@duoc.cl', 'ana@profesor.duoc.cl']) {
      expect(validarLogin({ correo, password: 'x'.repeat(72) })).toEqual({})
    }
    expect(validarLogin({ correo: 'ana.example', password: '1234567' }).correo).toContain('inválido')
    expect(validarLogin({ correo: 'ana@example.org', password: 'x'.repeat(73) }).password).toContain('72')
    expect(validarLogin({ correo: 'x'.repeat(95) + '@gmail.com', password: '12345678' }).correo).toContain('100')
  })

  it('controla mensajes, dominios y longitudes en el formulario de contacto', () => {
    const datos = { nombre: 'Ana', correo: 'ana@gmail.com', mensaje: 'Hola TechStore' }
    expect(Object.keys(validarContacto({ nombre: ' ', correo: '', mensaje: '' }))).toEqual(['nombre', 'correo', 'mensaje'])
    for (const dominio of ['gmail.com', 'duoc.cl', 'profesor.duoc.cl']) {
      expect(validarContacto({ ...datos, correo: 'ana@' + dominio })).toEqual({})
    }
    expect(Object.keys(validarContacto({ nombre: 'x'.repeat(101), correo: 'x'.repeat(95) + '@gmail.com', mensaje: 'x'.repeat(501) })))
      .toEqual(['nombre', 'correo', 'mensaje'])
    for (const correo of ['ana.example', 'ana@gmail']) {
      expect(validarContacto({ ...datos, correo }).correo).toContain('válido')
    }
    expect(validarContacto({ ...datos, correo: 'ana@example.org' }).correo).toContain('no está permitido')
  })
})