import { getMenu } from "./getMenu";
import { searchMenu } from "./searchMenu";
import { addItem } from "./addItem";
import { updateItem } from "./updateItem";
import { removeItem } from "./removeItem";
import { getCart } from "./getCart";
import { confirmOrder } from "./confirmOrder";
import { escalate } from "./escalate";

export type ToolContext = { order_id: string };
export type ToolResult = { name: string; result: unknown };

export async function dispatchTool(
  ctx: ToolContext,
  name: string,
  args: Record<string, unknown>
): Promise<ToolResult> {
  switch (name) {
    case "get_menu":
      return { name, result: await getMenu() };
    case "search_menu":
      return { name, result: await searchMenu(args as any) };
    case "add_item":
      return {
        name,
        result: await addItem({ ...(args as any), order_id: ctx.order_id }),
      };
    case "update_item":
      return {
        name,
        result: await updateItem({ ...(args as any), order_id: ctx.order_id }),
      };
    case "remove_item":
      return {
        name,
        result: await removeItem({ ...(args as any), order_id: ctx.order_id }),
      };
    case "get_cart":
      return { name, result: await getCart({ order_id: ctx.order_id }) };
    case "confirm_order":
      return { name, result: await confirmOrder({ order_id: ctx.order_id }) };
    case "escalate":
      return {
        name,
        result: await escalate({ ...(args as any), order_id: ctx.order_id }),
      };
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
