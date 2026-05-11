import { loadCart } from "./cart";
import type { CartSummary } from "./types";

export async function getCart(input: { order_id: string }): Promise<CartSummary> {
  return loadCart(input.order_id);
}
