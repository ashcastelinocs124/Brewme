import OpenAI from "openai";
import { env } from "../env";
import { toolSchemas } from "../tools/schemas";
import { dispatchTool, type ToolContext } from "../tools";
import { SYSTEM_PROMPT } from "./systemPrompt";

const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL ?? "gpt-5";

export type AgentEvent =
  | { type: "text_delta"; text: string }
  | { type: "tool_call_started"; name: string }
  | { type: "tool_result"; name: string; result: unknown }
  | { type: "turn_complete" };

type ChatMsg = OpenAI.Chat.Completions.ChatCompletionMessageParam;

export class Agent {
  private history: ChatMsg[] = [{ role: "system", content: SYSTEM_PROMPT }];
  private currentUserText = "";
  private failCounts = new Map<string, number>();

  constructor(private ctx: ToolContext) {}

  async *handleUserTurn(userText: string): AsyncGenerator<AgentEvent> {
    this.currentUserText = userText;
    this.history.push({ role: "user", content: userText });

    while (true) {
      const stream = await client.chat.completions.create({
        model: MODEL,
        messages: this.history,
        tools: toolSchemas,
        stream: true,
      });

      let assistantText = "";
      const toolCallsAcc: Record<number, { id: string; name: string; args: string }> = {};

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        if (!delta) continue;
        if (delta.content) {
          assistantText += delta.content;
          yield { type: "text_delta", text: delta.content };
        }
        if (delta.tool_calls) {
          for (const tc of delta.tool_calls) {
            const idx = tc.index ?? 0;
            const acc = (toolCallsAcc[idx] ??= { id: "", name: "", args: "" });
            if (tc.id) acc.id = tc.id;
            if (tc.function?.name) acc.name = tc.function.name;
            if (tc.function?.arguments) acc.args += tc.function.arguments;
          }
        }
      }

      const calls = Object.values(toolCallsAcc).filter((c) => c.name);
      if (calls.length === 0) {
        this.history.push({ role: "assistant", content: assistantText });
        yield { type: "turn_complete" };
        return;
      }

      this.history.push({
        role: "assistant",
        content: assistantText || null,
        tool_calls: calls.map((c) => ({
          id: c.id,
          type: "function" as const,
          function: { name: c.name, arguments: c.args || "{}" },
        })),
      });

      for (const call of calls) {
        yield { type: "tool_call_started", name: call.name };
        const args = safeJson(call.args);
        const out = await dispatchTool(this.ctx, call.name, args);
        yield { type: "tool_result", name: out.name, result: out.result };
        this.history.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(out.result),
        });

        if (call.name === "add_item") {
          const itemId = (args as any).item_id as string;
          const r = out.result as { ok?: boolean };
          if (r?.ok === false) {
            const c = (this.failCounts.get(itemId) ?? 0) + 1;
            this.failCounts.set(itemId, c);
            if (c >= 2) {
              const escOut = await dispatchTool(this.ctx, "escalate", {
                reason: "low_confidence",
                transcript_snippet: this.currentUserText.slice(0, 200),
              });
              yield { type: "tool_result", name: "escalate", result: escOut.result };
              this.history.push({
                role: "tool",
                tool_call_id: `auto-esc-${Date.now()}`,
                content: JSON.stringify(escOut.result),
              });
            }
          } else {
            this.failCounts.delete(itemId);
          }
        }
      }
    }
  }
}

function safeJson(s: string): Record<string, unknown> {
  try {
    return JSON.parse(s || "{}");
  } catch {
    return {};
  }
}
