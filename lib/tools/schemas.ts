import type OpenAI from "openai";

export const toolSchemas: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_menu",
      description:
        "Return the full menu (items, modifier groups, modifiers). Call once at conversation start.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function",
    function: {
      name: "search_menu",
      description: "Filter the menu by text query and/or excluded allergens.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
          filter_allergens: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_item",
      description:
        "Add an item to the current order with selected modifiers. Returns authoritative pricing.",
      parameters: {
        type: "object",
        required: ["item_id", "quantity", "modifiers"],
        properties: {
          item_id: { type: "string" },
          quantity: { type: "integer", minimum: 1 },
          modifiers: {
            type: "array",
            items: {
              type: "object",
              required: ["group_id", "modifier_id"],
              properties: {
                group_id: { type: "string" },
                modifier_id: { type: "string" },
              },
              additionalProperties: false,
            },
          },
          notes: { type: "string" },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_item",
      description: "Modify an existing cart line: change quantity, modifiers, or notes.",
      parameters: {
        type: "object",
        required: ["order_item_id"],
        properties: {
          order_item_id: { type: "string" },
          quantity: { type: "integer", minimum: 1 },
          modifiers: {
            type: "array",
            items: {
              type: "object",
              required: ["group_id", "modifier_id"],
              properties: {
                group_id: { type: "string" },
                modifier_id: { type: "string" },
              },
            },
          },
          notes: { type: "string" },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "remove_item",
      description: "Remove a line from the current order.",
      parameters: {
        type: "object",
        required: ["order_item_id"],
        properties: { order_item_id: { type: "string" } },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_cart",
      description: "Re-fetch the current cart from the database (re-grounding).",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function",
    function: {
      name: "confirm_order",
      description: "Finalize and submit the order. Returns payment status and ETA.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function",
    function: {
      name: "escalate",
      description: "Hand off to a human staff member.",
      parameters: {
        type: "object",
        required: ["reason"],
        properties: {
          reason: {
            type: "string",
            enum: [
              "allergy",
              "low_confidence",
              "customer_request",
              "payment_fail",
              "out_of_stock",
            ],
          },
          transcript_snippet: { type: "string" },
        },
        additionalProperties: false,
      },
    },
  },
];
