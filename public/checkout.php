<?php
require __DIR__ . '/../app/Database.php';
$pdo=Database::connect(); $id=filter_input(INPUT_GET,'product',FILTER_VALIDATE_INT);
$stmt=$pdo->prepare('SELECT * FROM products WHERE id=? AND active=1'); $stmt->execute([$id]); $p=$stmt->fetch();
if(!$p){http_response_code(404);exit('Paquete no disponible');}
$error='';
if($_SERVER['REQUEST_METHOD']==='POST'){
  $player=trim($_POST['player_id']??''); $method=$_POST['payment_method']??'';
  if(!preg_match('/^[0-9]{5,20}$/',$player)) $error='Escribe un ID de jugador válido.';
  elseif(!in_array($method,['binance','nequi','transferencia'],true)) $error='Selecciona un método de pago válido.';
  else {
    $code=strtoupper(bin2hex(random_bytes(8)));
    $q=$pdo->prepare('INSERT INTO orders(order_code,product_id,player_id,payment_method,amount_cop) VALUES(?,?,?,?,?)');
    $q->execute([$code,$p['id'],$player,$method,$p['price_cop']]);
    header('Location: order.php?code='.urlencode($code)); exit;
  }
}
function money(int $n):string{return '$'.number_format($n,0,',','.').' COP';}
?>
<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Checkout | andresstore</title><link rel="stylesheet" href="style.css"></head><body><header><a class="logo" href="index.php">ANDRES<span>STORE</span></a><a href="index.php">← Volver</a></header><main class="checkout"><p class="eyebrow">FINALIZAR COMPRA</p><h1>Tu recarga</h1><article class="summary"><span><?= $p['category']==='diamantes'?'💎':'🧩' ?></span><div><b><?= htmlspecialchars($p['name']) ?></b><small>Free Fire</small></div><strong><?= money((int)$p['price_cop']) ?></strong></article>
<?php if($error): ?><p class="error"><?= htmlspecialchars($error) ?></p><?php endif; ?>
<form method="post"><label>ID de jugador</label><input name="player_id" inputmode="numeric" required minlength="5" maxlength="20" placeholder="Ej. 1234567890"><label>Método de pago</label><select name="payment_method" required><option value="">Seleccionar</option><option value="binance">Binance</option><option value="nequi">Nequi</option><option value="transferencia">Transferencia bancaria</option></select><button class="primary full">Crear pedido</button><p class="fine">Este prototipo crea el pedido pendiente. El pago y la recarga se habilitarán al conectar los proveedores oficiales.</p></form></main></body></html>
