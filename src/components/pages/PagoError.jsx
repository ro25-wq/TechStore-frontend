import { Link, useLocation } from 'react-router-dom'

export default function PagoError() {
  const { state } = useLocation()

  return (
    <section className="pago-error-contenedor">
      <div className="pago-error-tarjeta">
        <h2>No pudimos confirmar tu pedido</h2>
        <p className="pago-error-texto">
          {state?.mensaje || 'Tu carrito sigue disponible. Revisa el pedido antes de volver a intentar.'}
        </p>
        <div className="pago-error-aviso">
          <div>
            <strong>No se realizó ningún cobro</strong>
            <p>Si el envío se interrumpió, revisa Mis compras antes de reenviar el pedido.</p>
          </div>
        </div>
        <div className="pago-error-acciones">
          <Link to="/checkout" state={state?.form ? { form: state.form } : undefined}
            className="pago-error-boton-principal">
            Intentar nuevamente
          </Link>
          <Link to="/mis-compras" className="pago-error-boton-secundario">Revisar mis compras</Link>
          <Link to="/carrito" className="pago-error-boton-secundario">Volver al carrito</Link>
        </div>
      </div>
    </section>
  )
}
