export type ToppingSelection = { inventory_item_id: string; name: string; portions: number };

export function selectedPortions(toppings: ToppingSelection[]) {
  return toppings.reduce((total, topping) => total + topping.portions, 0);
}

export function addTopping(toppings: ToppingSelection[], option: ToppingSelection, required: number) {
  if (selectedPortions(toppings) >= required) return toppings;
  const existing = toppings.find((topping) => topping.inventory_item_id === option.inventory_item_id);
  return existing
    ? toppings.map((topping) => topping.inventory_item_id === option.inventory_item_id ? { ...topping, portions: topping.portions + 1 } : topping)
    : [...toppings, { ...option, portions: 1 }];
}

export function lineSignature(productId: string, toppings: ToppingSelection[]) {
  return `${productId}:${toppings.map((item) => `${item.inventory_item_id}-${item.portions}`).sort().join(",")}`;
}
