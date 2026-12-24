export const rechargePackages = [
  { productKey: '341', diamonds: '341', price: 10000 },
  { productKey: '572', diamonds: '572', price: 18000 },
  { productKey: '1166', diamonds: '1.166', price: 35000 },
  { productKey: '2398', diamonds: '2.398', price: 70000 },
  { productKey: '6160', diamonds: '6.160', price: 160000 },
  { productKey: '8558', diamonds: '8.558', price: 220000 },
  { productKey: '12320', diamonds: '12.320', price: 310000 },
  { productKey: '18480', diamonds: '18.480', price: 460000 },
] as const;

export function findRechargePackage(productKey: string) {
  return rechargePackages.find((item) => item.productKey === productKey);
}
