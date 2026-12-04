import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

const root = process.cwd();
const envLocalPath = resolve(root, ".env.local");
const aiConfigPath = resolve(root, "config/ai.json");
const timeoutMs = 20_000;

function loadLocalEnv(text) {
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;

    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, "").trim();
    }

    if (!process.env[match[1]]) process.env[match[1]] = value;
  }
}

function percentile(values, percentileValue) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((percentileValue / 100) * sorted.length);
  return sorted[Math.max(0, rank - 1)];
}

function header(headers, ...names) {
  for (const name of names) {
    const value = headers.get(name);
    if (value !== null) return value;
  }
  return "n/a";
}

function formatMs(value) {
  return value === null ? "n/a" : `${Math.round(value)} ms`;
}

function table(rows) {
  const headers = [
    "Provider",
    "Model",
    "RPM",
    "RPD",
    "TPM",
    "TPD",
    "p50",
    "p95",
    "Samples",
    "Result",
  ];
  const values = rows.map(row => [
    row.provider,
    row.model,
    row.rpm,
    row.rpd,
    row.tpm,
    row.tpd,
    row.p50,
    row.p95,
    row.samples,
    row.result,
  ]);
  const widths = headers.map((name, index) =>
    Math.max(name.length, ...values.map(value => String(value[index]).length)),
  );
  const formatRow = cells =>
    `| ${cells.map((cell, index) => String(cell).padEnd(widths[index])).join(" | ")} |`;

  console.log(formatRow(headers));
  console.log(`|-${widths.map(width => "-".repeat(width)).join("-|-")}-|`);
  for (const value of values) console.log(formatRow(value));
}

async function request(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = performance.now();
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const bodyText = await response.text();
    const elapsedMs = performance.now() - startedAt;
    let body;
    try {
      body = bodyText ? JSON.parse(bodyText) : {};
    } catch {
      body = { message: bodyText.slice(0, 500) };
    }
    return { response, body, elapsedMs };
  } finally {
    clearTimeout(timeout);
  }
}

function requireOk(result, provider, operation) {
  if (!result.response.ok) {
    const message =
      result.body?.error?.message ??
      result.body?.message ??
      result.response.statusText ??
      "Request failed";
    throw new Error(`${provider} ${operation}: HTTP ${result.response.status} — ${message}`);
  }
}

async function resolveGroqModel(apiKey, pinnedModel, allowDiscovery) {
  const override = process.env.GROQ_MODEL?.trim();
  if (override) return override;
  if (!allowDiscovery) return pinnedModel;

  const result = await request("https://api.groq.com/openai/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  requireOk(result, "Groq", "model discovery");
  const models = (result.body.data ?? [])
    .filter(model => model.active !== false)
    .map(model => model.id)
    .filter(id => !/(whisper|guard|safety|embedding|speech|audio)/i.test(id));
  if (!models.length) throw new Error("Groq returned no chat-capable model candidates.");
  return models[0];
}

async function resolveGeminiModel(apiKey, pinnedModel, allowDiscovery) {
  const override = process.env.GEMINI_MODEL?.trim();
  if (override) return override.replace(/^models\//, "");
  if (!allowDiscovery) return pinnedModel.replace(/^models\//, "");

  const result = await request("https://generativelanguage.googleapis.com/v1beta/models", {
    headers: { "x-goog-api-key": apiKey },
  });
  requireOk(result, "Gemini", "model discovery");
  const models = (result.body.models ?? [])
    .filter(model => (model.supportedGenerationMethods ?? []).includes("generateContent"))
    .map(model => model.name?.replace(/^models\//, ""))
    .filter(name => name && /gemini/i.test(name) && !/embedding|tts|image|audio/i.test(name));
  const selected = models.find(name => /flash/i.test(name)) ?? models[0];
  if (!selected) throw new Error("Gemini returned no generateContent model candidates.");
  return selected;
}

function ensureFreeOpenRouterModel(model, models) {
  const selected = models.find(candidate => candidate.id === model);
  if (!model.endsWith(":free") || !selected) {
    throw new Error("OPENROUTER_MODEL must be a model returned by the API with a :free suffix.");
  }
  if (selected.pricing?.prompt !== "0" || selected.pricing?.completion !== "0") {
    throw new Error("Selected OpenRouter model is not marked free by the current models API.");
  }
}

async function fetchOpenRouterModels(apiKey) {
  const result = await request("https://openrouter.ai/api/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  requireOk(result, "OpenRouter", "model discovery");
  return result.body.data ?? [];
}

async function fetchOpenRouterKeyMetadata(apiKey) {
  const result = await request("https://openrouter.ai/api/v1/key", {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  requireOk(result, "OpenRouter", "key quota lookup");
  return result.body.data ?? {};
}

function groqCall(apiKey, model) {
  return request("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: "Reply with OK." }],
      max_tokens: 4,
      temperature: 0,
    }),
  });
}

function geminiCall(apiKey, model) {
  return request(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Reply with OK." }] }],
        generationConfig: { maxOutputTokens: 4, temperature: 0 },
      }),
    },
  );
}

function openRouterCall(apiKey, model) {
  return request("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: "Reply with OK." }],
      max_tokens: 4,
      temperature: 0,
    }),
  });
}

async function probeProvider({ provider, apiKey, discoverModel, call }) {
  if (!apiKey) {
    return {
      provider,
      model: "—",
      rpm: "n/a",
      rpd: "n/a",
      tpm: "n/a",
      tpd: "n/a",
      p50: "n/a",
      p95: "n/a",
      samples: "0",
      result: "SKIPPED (no key)",
    };
  }

  let model = "unknown";
  const latencies = [];
  let lastHeaders = new Headers();
  let resultText = "OK";

  try {
    model = await discoverModel();
    for (let index = 0; index < sampleCount; index += 1) {
      const result = await call(model);
      lastHeaders = result.response.headers;
      if (!result.response.ok) {
        requireOk(result, provider, "probe");
      }
      latencies.push(result.elapsedMs);
      if (index < sampleCount - 1) {
        await new Promise(resolveDelay => setTimeout(resolveDelay, 300));
      }
    }
  } catch (error) {
    resultText = `ERROR: ${String(error.message).replace(/\|/g, "/")}`;
  }

  return {
    provider,
    model,
    rpm: header(lastHeaders, "x-ratelimit-limit-rpm", "x-ratelimit-limit-requests-per-minute"),
    rpd: header(lastHeaders, "x-ratelimit-limit-requests", "x-ratelimit-limit-rpd"),
    tpm: header(lastHeaders, "x-ratelimit-limit-tokens", "x-ratelimit-limit-tpm"),
    tpd: header(lastHeaders, "x-ratelimit-limit-tpd"),
    p50: formatMs(percentile(latencies, 50)),
    p95: formatMs(percentile(latencies, 95)),
    samples: `${latencies.length}/${sampleCount}`,
    result: resultText,
  };
}

let sampleCount = 5;

async function main() {
  if (existsSync(envLocalPath)) {
    loadLocalEnv(await readFile(envLocalPath, "utf8"));
  }

  const configuredSamples = Number(process.env.AI_LIMIT_PROBE_SAMPLES ?? "5");
  if (!Number.isInteger(configuredSamples) || configuredSamples < 3 || configuredSamples > 10) {
    throw new Error("AI_LIMIT_PROBE_SAMPLES must be an integer from 3 to 10.");
  }
  sampleCount = configuredSamples;
  const aiConfig = JSON.parse(await readFile(aiConfigPath, "utf8"));
  const allowDiscovery = process.env.AI_PROBE_AUTO_DISCOVER === "1";

  console.log("AI provider limit probe — low-volume sequential requests; this is not a load test.");
  console.log(`Samples per configured provider: ${sampleCount}. Keys are never printed.`);
  console.log(
    `Model discovery: ${allowDiscovery ? "enabled for this dev probe only" : "disabled; using pinned model IDs"}.`,
  );
  if (!existsSync(envLocalPath)) {
    console.log("No .env.local found; using process environment variables only.");
  }

  const rows = [];
  rows.push(
    await probeProvider({
      provider: "Groq",
      apiKey: process.env.GROQ_API_KEY,
      discoverModel: () =>
        resolveGroqModel(
          process.env.GROQ_API_KEY,
          aiConfig.providers.groq.model,
          allowDiscovery,
        ),
      call: model => groqCall(process.env.GROQ_API_KEY, model),
    }),
  );
  rows.push(
    await probeProvider({
      provider: "Gemini",
      apiKey: process.env.GEMINI_API_KEY,
      discoverModel: () =>
        resolveGeminiModel(
          process.env.GEMINI_API_KEY,
          aiConfig.providers.gemini.model,
          allowDiscovery,
        ),
      call: model => geminiCall(process.env.GEMINI_API_KEY, model),
    }),
  );

  let openRouterModels;
  const openRouterKey = process.env.OPENROUTER_API_KEY;
  if (openRouterKey) {
    try {
      openRouterModels = await fetchOpenRouterModels(openRouterKey);
      const keyMetadata = await fetchOpenRouterKeyMetadata(openRouterKey);
      const selectedModel =
        process.env.OPENROUTER_MODEL?.trim() ||
        (!allowDiscovery
          ? aiConfig.providers.openrouter.model
          : openRouterModels.find(
          model =>
            model.id?.endsWith(":free") &&
            model.pricing?.prompt === "0" &&
            model.pricing?.completion === "0" &&
            (model.architecture?.output_modalities ?? ["text"]).includes("text"),
            )?.id);
      ensureFreeOpenRouterModel(selectedModel ?? "", openRouterModels);
      const row = await probeProvider({
        provider: "OpenRouter",
        apiKey: openRouterKey,
        discoverModel: async () => selectedModel,
        call: model => openRouterCall(openRouterKey, model),
      });
      const freeRequests = keyMetadata.free_model_daily_requests;
      if (freeRequests?.limit !== undefined) {
        row.rpd = `free ${freeRequests.used ?? "?"}/${freeRequests.limit}`;
      }
      rows.push(row);
    } catch (error) {
      rows.push({
        provider: "OpenRouter",
        model: process.env.OPENROUTER_MODEL?.trim() || aiConfig.providers.openrouter.model,
        rpm: "n/a",
        rpd: "n/a",
        tpm: "n/a",
        tpd: "n/a",
        p50: "n/a",
        p95: "n/a",
        samples: "0",
        result: `ERROR: ${String(error.message).replace(/\|/g, "/")}`,
      });
    }
  } else {
    rows.push(
      await probeProvider({
        provider: "OpenRouter",
        apiKey: "",
        discoverModel: async () => aiConfig.providers.openrouter.model,
        call: model => openRouterCall("", model),
      }),
    );
  }

  table(rows);
  console.log("");
  console.log("RPM/RPD/TPM/TPD show API response headers when present; n/a means the provider does not expose that limit here.");
  console.log("Confirm account-specific quotas in each provider console. OpenRouter free daily requests are account/key-specific.");
  console.log("A successful API probe does not prove a provider/model is free for this account; check the account's current tier and billing page.");
  console.log("p50/p95 are from successful calls only; with few samples they are rough latency observations, not capacity guarantees.");
}

main().catch(error => {
  console.error(`Probe setup failed: ${error.message}`);
  process.exitCode = 1;
});
