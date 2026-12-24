<?php
/**
 * Adaptador pendiente para un proveedor autorizado con API documentada.
 * No marcar como entregado hasta recibir confirmación verificable del proveedor.
 */
interface SupplierAdapter {
  public function deliver(string $playerId, string $productCode, string $orderCode): array;
}
