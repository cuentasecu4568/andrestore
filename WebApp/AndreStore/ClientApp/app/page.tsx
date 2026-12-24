'use client';

import * as React from 'react';
import { rechargePackages } from '@/app/lib/products';

const formatMoney = (amount: number) =>
  '$' + new Intl.NumberFormat('es-CO').format(amount) + ' COP';

export default function HomePage() {
  const [playerId, setPlayerId] = React.useState('');
  const [selectedPackage, setSelectedPackage] = React.useState<(typeof rechargePackages)[number]>(rechargePackages[0]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState('');
  const checkoutAttemptId = React.useRef<string | null>(null);

  const isPlayerIdValid = /^[0-9]{5,20}$/.test(playerId.trim());
  const canBuy = isPlayerIdValid && !isSubmitting;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isPlayerIdValid) {
      setError('Escribe un ID de jugador válido de 5 a 20 dígitos.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    checkoutAttemptId.current ??= crypto.randomUUID().replaceAll('-', '');

    try {
      const response = await fetch('/api/wompi/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productKey: selectedPackage.productKey,
          playerId: playerId.trim(),
          attemptId: checkoutAttemptId.current,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error?.message ?? 'No se pudo iniciar el pago.');
        return;
      }

      window.location.assign(result.checkoutUrl);
    } catch (requestError) {
      console.error('Could not start the Wompi checkout.', requestError);
      setError('No se pudo conectar con la pasarela. Inténtalo de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <header className="site-header">
        <a className="logo" href="/" aria-label="ANDRESSTORE.com, inicio">
          ANDRES<span>STORE</span><small>.com</small>
        </a>
        <span className="tag">Recargas LATAM</span>
      </header>

      <main className="recharge-main">
        <section className="hero" aria-labelledby="page-title">
          <p className="eyebrow">FREE FIRE</p>
          <h1 id="page-title">Recarga de diamantes</h1>
          <p>Solo necesitas tu ID de jugador. Nunca te pedimos tu contraseña.</p>
        </section>

        <form className="order-form" onSubmit={submit}>
          <section className="step" aria-labelledby="player-heading">
            <h2 id="player-heading"><span>1.</span> Tu ID de jugador</h2>
            <label className="sr-only" htmlFor="player-id">ID de jugador</label>
            <input
              id="player-id"
              name="player_id"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={20}
              pattern="[0-9]{5,20}"
              placeholder="Ejemplo: 123456789"
              value={playerId}
              onChange={(event) => {
                setPlayerId(event.target.value);
                checkoutAttemptId.current = null;
                setError('');
              }}
              required
            />
            <p className="field-hint">Escribe el ID numérico de tu cuenta (de 5 a 20 dígitos).</p>
          </section>

          <fieldset className="step">
            <legend><span>2.</span> Elige tu paquete</legend>
            <div className="package-grid">
              {rechargePackages.map((item) => {
                const selected = selectedPackage.diamonds === item.diamonds;
                return (
                  <button
                    key={item.diamonds}
                    className={`package${selected ? ' is-selected' : ''}`}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setSelectedPackage(item);
                      checkoutAttemptId.current = null;
                      setError('');
                    }}
                  >
                    <span className="diamond" aria-hidden="true">💎</span>
                    <span className="package-name">{item.diamonds} diamantes</span>
                    <span className="package-price">{formatMoney(item.price)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <section className="step payment-step" aria-labelledby="payment-heading">
            <h2 id="payment-heading"><span>3.</span> Pago seguro</h2>
            <p className="field-hint">Wompi te mostrará los medios de pago habilitados para tu comercio, como Nequi.</p>
            <div className="total-row">
              <span>Total a pagar</span>
              <strong>{formatMoney(selectedPackage.price)}</strong>
            </div>
            <button className="buy-button" type="submit" disabled={!canBuy}>
              {isSubmitting ? 'Conectando con Wompi...' : 'Continuar a pagar con Wompi'}
            </button>
            <p className="checkout-hint">En producción, la recarga se envía solo tras confirmar el pago. En pruebas no se envía ninguna recarga real.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
          </section>
        </form>

        <p className="security-note"><span aria-hidden="true">🔒</span> Compra segura · Nunca compartas tu contraseña de Free Fire</p>
      </main>

      <footer className="site-footer">© {new Date().getFullYear()} ANDRESSTORE.com · Recargas Free Fire</footer>
    </>
  );
}
