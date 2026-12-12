import { z } from "zod";


export const ForwardItemSchema = z.object({
  id: z.string(),
  section: z.enum(["workflow", "feat", "learning"]),
  title: z.string(),
  body: z.string(),
  tech: z.array(z.string()),
});

export type ForwardItem = z.infer<typeof ForwardItemSchema>;

export const forwardHeading = "Forward";

export const forward: ForwardItem[] = [
  {
    id: "fw-workflow",
    section: "workflow",
    title: "Agentic development workflow",
    body: "Agentic workflows with OpenCode and Codex, against local open-weight models: DeepSeek V4 Flash (9B, MTP), Gemma 4 (26B, A4B), and Qwen 3.8 (35B, A3B). Work covers tool calling, prompt and context design, refactoring, and investigative coding. When a local model is selected, inference runs locally; data handling for hosted tools depends on the service and configuration.",
    tech: [
      "LM Studio",
      "OpenCode",
      "Codex",
      "DeepSeek V4 Flash (9B, MTP)",
      "Gemma 4 (26B, A4B)",
      "Qwen 3.8 (35B, A3B)",
    ],
  },
  {
    id: "fw-mcp",
    section: "feat",
    title: "MCP tool servers shipped",
    body: "Hand gives an agent a headless browser and the Windows desktop in one Rust binary; Gladius drives headless Chrome over CDP; Puppet controls the desktop without stealing focus. Each is served over MCP from a native binary, and the rea-shim launcher serves the upstream rea tools over MCP from one line.",
    tech: ["Hand", "Gladius", "Puppet", "rea-shim", "MCP", "CDP", "UIA"],
  },
  {
    id: "fw-plugins",
    section: "feat",
    title: "OpenCode plugin builds",
    body: "Flight Deck renders live session telemetry as a configurable TUI sidebar, and Bifrost bridges V1-era plugin hooks onto the OpenCode V2 runtime.",
    tech: ["OpenCode plugin API", "TypeScript", "JSONC"],
  },
  {
    id: "fw-spec",
    section: "learning",
    title: "Spec-driven development",
    body: "Plan-first assisted builds: the change is specified before the agent writes it, the same discipline the contract tests enforce on the API side.",
    tech: ["Spec-Driven Development", "Prompt Libraries"],
  },
  {
    id: "fw-local",
    section: "learning",
    title: "Local-model workflows",
    body: "Investigative coding and refactoring against local open-weight models, with prompts evaluated against the real repository instead of a good-looking sample.",
    tech: ["Local LLM Workflows", "Investigative Coding"],
  },
];

const forwardValidation = ForwardItemSchema.array().safeParse(forward);
if (!forwardValidation.success) {
  throw new Error(
    "content/forward.ts: Forward data failed schema validation: " +
      forwardValidation.error.issues.map((issue) => issue.message).join("; "),
  );
}
