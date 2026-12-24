<?php
$packages = [
  ['diamonds' => '341', 'price' => 10000],
  ['diamonds' => '572', 'price' => 18000],
  ['diamonds' => '1.166', 'price' => 35000],
  ['diamonds' => '2.398', 'price' => 70000],
  ['diamonds' => '6.160', 'price' => 160000],
  ['diamonds' => '8.558', 'price' => 220000],
  ['diamonds' => '12.320', 'price' => 310000],
  ['diamonds' => '18.480', 'price' => 460000],
];
function money(int $amount): string {
  return '$' . number_format($amount, 0, ',', '.') . ' COP';
}
?>
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#090909">
  <meta name="description" content="Recarga diamantes de Free Fire de forma rápida y segura.">
  <title>ANDRESSTORE.com | Recargas Free Fire</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="site-header">
    <a class="logo" href="index.php" aria-label="ANDRESSTORE.com, inicio">ANDRES<span>STORE</span><small>.com</small></a>
    <span class="tag">Recargas LATAM</span>
  </header>

  <main>
    <section class="hero" aria-labelledby="page-title">
      <p class="eyebrow">FREE FIRE</p>
      <h1 id="page-title">Recarga de diamantes</h1>
      <p>Solo necesitas tu ID de jugador. Nunca te pedimos tu contraseña.</p>
    </section>

    <form class="order-form" id="recharge-form">
      <section class="step" aria-labelledby="player-heading">
        <h2 id="player-heading"><span>1.</span> Tu ID de jugador</h2>
        <label class="sr-only" for="player-id">ID de jugador</label>
        <input id="player-id" name="player_id" type="text" inputmode="numeric"
          autocomplete="off" maxlength="20" pattern="[0-9]{5,20}"
          placeholder="Ejemplo: 123456789" required>
        <p class="field-hint">Escribe el ID numérico de tu cuenta (de 5 a 20 dígitos).</p>
      </section>

      <fieldset class="step">
        <legend><span>2.</span> Elige tu paquete</legend>
        <div class="package-grid">
          <?php foreach ($packages as $index => $package): ?>
            <button class="package<?= $index === 0 ? ' is-selected' : '' ?>" type="button"
              data-diamonds="<?= htmlspecialchars($package['diamonds'], ENT_QUOTES, 'UTF-8') ?>"
              data-price="<?= $package['price'] ?>" aria-pressed="<?= $index === 0 ? 'true' : 'false' ?>">
              <span class="diamond" aria-hidden="true">💎</span>
              <span class="package-name"><?= htmlspecialchars($package['diamonds'], ENT_QUOTES, 'UTF-8') ?> diamantes</span>
              <span class="package-price"><?= money($package['price']) ?></span>
            </button>
          <?php endforeach; ?>
        </div>
      </fieldset>

      <fieldset class="step payment-step">
        <legend><span>3.</span> Método de pago</legend>
        <div class="payment-options">
          <button class="payment-option" type="button" data-payment="Nequi" aria-pressed="false">Nequi</button>
          <button class="payment-option" type="button" data-payment="PayPal" aria-pressed="false">PayPal</button>
        </div>
        <div class="total-row">
          <span>Total a pagar</span>
          <strong id="total"><?= money($packages[0]['price']) ?></strong>
        </div>
        <button class="buy-button" id="buy-button" type="submit" disabled>Comprar por WhatsApp</button>
        <p class="checkout-hint">Al continuar, podrás compartir tu pedido por WhatsApp y coordinar el pago.</p>
        <p class="form-error" id="form-error" role="alert" hidden></p>
      </fieldset>
    </form>

    <p class="security-note"><span aria-hidden="true">🔒</span> Compra segura · Nunca compartas tu contraseña de Free Fire</p>
  </main>

  <footer>© <?= date('Y') ?> ANDRESSTORE.com · Recargas Free Fire</footer>

  <script>
    (() => {
      const form = document.getElementById('recharge-form');
      const playerInput = document.getElementById('player-id');
      const total = document.getElementById('total');
      const buyButton = document.getElementById('buy-button');
      const error = document.getElementById('form-error');
      const packages = Array.from(document.querySelectorAll('.package'));
      const paymentOptions = Array.from(document.querySelectorAll('.payment-option'));
      let selectedPackage = packages[0];
      let selectedPayment = '';

      const formatMoney = amount => '$' + new Intl.NumberFormat('es-CO').format(amount) + ' COP';
      const isPlayerIdValid = () => /^[0-9]{5,20}$/.test(playerInput.value.trim());

      function updateForm() {
        buyButton.disabled = !isPlayerIdValid() || !selectedPayment;
        if (error.hidden === false && isPlayerIdValid()) {
          error.hidden = true;
        }
      }

      packages.forEach(button => {
        button.addEventListener('click', () => {
          packages.forEach(option => {
            const selected = option === button;
            option.classList.toggle('is-selected', selected);
            option.setAttribute('aria-pressed', String(selected));
          });
          selectedPackage = button;
          total.textContent = formatMoney(Number(button.dataset.price));
        });
      });

      paymentOptions.forEach(button => {
        button.addEventListener('click', () => {
          paymentOptions.forEach(option => {
            const selected = option === button;
            option.classList.toggle('is-selected', selected);
            option.setAttribute('aria-pressed', String(selected));
          });
          selectedPayment = button.dataset.payment;
          updateForm();
        });
      });

      playerInput.addEventListener('input', updateForm);

      form.addEventListener('submit', event => {
        event.preventDefault();
        if (!isPlayerIdValid()) {
          error.textContent = 'Escribe un ID de jugador válido de 5 a 20 dígitos.';
          error.hidden = false;
          playerInput.focus();
          return;
        }
        if (!selectedPayment) {
          error.textContent = 'Selecciona un método de pago para continuar.';
          error.hidden = false;
          return;
        }

        const message = [
          'Hola, quiero comprar una recarga de Free Fire.',
          'ID de jugador: ' + playerInput.value.trim(),
          'Paquete: ' + selectedPackage.dataset.diamonds + ' diamantes',
          'Total: ' + formatMoney(Number(selectedPackage.dataset.price)),
          'Método de pago: ' + selectedPayment
        ].join('\n');
        window.open('https://wa.me/573207198780?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
      });
    })();
  </script>
</body>
</html>
