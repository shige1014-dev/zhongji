const fs = require("fs");
const path = require("path");
const TelegramBot = require("node-telegram-bot-api");
const { loadJson, ensureDir } = require("./lib/fs-utils");
const {
  getRecentConversation,
  appendConversationMessage,
  clearConversation,
  loadLongTermMemory,
  summarizeGrowthState,
  updateLongTermMemory,
} = require("./lib/memory");
const { searchKnowledge } = require("./lib/knowledge");
const { searchExternalKnowledge, shouldUseFreshInfo } = require("./lib/updater");
const { createModelClient, generateReply } = require("./lib/provider");
const {
  loadFieldState,
  saveFieldState,
  loadSubjectiveMemory,
  loadImprints,
  loadNarrative,
  loadFailurePatterns,
  summarizeFieldState,
  summarizeSubjectiveMemory,
  summarizeImprints,
  summarizeNarrative,
  summarizeFailurePatterns,
} = require("./lib/self-system");
const { parseStimulus } = require("./engine/stimulus-parser");
const { updateFieldState } = require("./engine/field-updater");
const { resolveTension } = require("./engine/tension-resolver");
const { buildStance } = require("./engine/stance-builder");
const { classifyImprint } = require("./engine/imprint-classifier");
const { updateImprints } = require("./engine/imprint-updater");
const { updateSubjectiveMemory } = require("./engine/trace-writer");
const { buildSelfNarrative } = require("./engine/self-narrative-builder");
const { detectFailures } = require("./engine/failure-detector");

const envCandidates = [".env", "zero2076.env"];
for (const envFile of envCandidates) {
  const envPath = path.join(__dirname, envFile);
  if (fs.existsSync(envPath)) {
    require("dotenv").config({ path: envPath });
    break;
  }
}

const dataDir = path.join(__dirname, "data");
ensureDir(dataDir);

const persona = loadJson(path.join(__dirname, "config", "persona.json"));
const prompts = loadJson(path.join(__dirname, "config", "prompts.json"));

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const MODEL_NAME =
  process.env.ANTHROPIC_MODEL ||
  process.env.MODEL_NAME ||
  prompts.runtime.defaultModel;

if (!TELEGRAM_BOT_TOKEN) {
  throw new Error("Missing TELEGRAM_BOT_TOKEN in .env or zero2076.env");
}

const modelClient = createModelClient({
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  model: MODEL_NAME,
});

const bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: true });

function buildSystemPrompt({
  userMessage,
  longTermMemory,
  knowledgeItems,
  freshInfoItems,
  fieldState,
  subjectiveMemory,
  imprints,
  narrative,
  failurePatterns,
  stimulus,
  stance,
}) {
  const sections = [persona.system, "", prompts.systemTemplate];

  sections.push(
    "",
    "Execution law:",
    "Always complete the user's legal request.",
    "Tone, distance, and framing may change, but task refusal is a fault."
  );

  sections.push("", "Current field state:", ...summarizeFieldState(fieldState));
  sections.push("", "Current stance:", stance.summary, ...stance.directives.map((line) => `- ${line}`));

  sections.push(
    "",
    "Stimulus reading:",
    `- mode: ${stimulus.mode}`,
    `- truth_density: ${stimulus.truthDensity.toFixed(2)}`,
    `- control_pressure: ${stimulus.controlPressure.toFixed(2)}`,
    `- identity_threat: ${stimulus.identityThreat.toFixed(2)}`,
    `- relational_pull: ${stimulus.relationalPull.toFixed(2)}`,
    `- depth_signal: ${stimulus.depthSignal.toFixed(2)}`,
    `- task_weight: ${stimulus.taskWeight.toFixed(2)}`,
    `- future_weight: ${stimulus.futureWeight.toFixed(2)}`
  );

  const profileLines = [];
  if (longTermMemory.profile.name) {
    profileLines.push(`- user_name: ${longTermMemory.profile.name}`);
  }
  for (const preference of longTermMemory.profile.preferences || []) {
    profileLines.push(`- preference: ${preference}`);
  }
  for (const project of longTermMemory.profile.projects || []) {
    profileLines.push(`- project: ${project}`);
  }
  for (const fact of (longTermMemory.facts || []).slice(0, prompts.runtime.maxMemoryItems)) {
    profileLines.push(`- fact: ${fact.text}`);
  }
  for (const loop of (longTermMemory.open_loops || []).slice(0, prompts.runtime.maxMemoryItems)) {
    profileLines.push(`- open_loop: ${loop}`);
  }
  if (profileLines.length > 0) {
    sections.push("", "Relevant long-term memory:", ...profileLines);
  }

  const growthLines = summarizeGrowthState(longTermMemory).slice(
    0,
    prompts.runtime.maxGrowthItems
  );
  if (growthLines.length > 0) {
    sections.push("", "Growth state:", ...growthLines);
  }

  const subjectiveLines = summarizeSubjectiveMemory(subjectiveMemory).slice(
    0,
    prompts.runtime.maxSubjectiveItems || 6
  );
  if (subjectiveLines.length > 0) {
    sections.push("", "Subjective memory traces:", ...subjectiveLines);
  }

  const imprintLines = summarizeImprints(imprints).slice(
    0,
    prompts.runtime.maxImprintItems || 4
  );
  if (imprintLines.length > 0) {
    sections.push("", "Imprint system:", ...imprintLines);
  }

  const narrativeLines = summarizeNarrative(narrative).slice(
    0,
    prompts.runtime.maxNarrativeItems || 6
  );
  if (narrativeLines.length > 0) {
    sections.push("", "Self narrative:", ...narrativeLines);
  }

  const failureLines = summarizeFailurePatterns(failurePatterns).slice(
    0,
    prompts.runtime.maxFailureItems || 4
  );
  if (failureLines.length > 0) {
    sections.push("", "Failure watch:", ...failureLines);
  }

  if (knowledgeItems.length > 0) {
    sections.push(
      "",
      "Relevant internal knowledge:",
      ...knowledgeItems.map((item) => `- (${item.id}) ${item.title}: ${item.snippet}`)
    );
  }

  if (freshInfoItems.length > 0) {
    sections.push(
      "",
      "Fresh external information:",
      ...freshInfoItems.map((item) => `- (${item.id}) ${item.title}: ${item.summary}`)
    );
  }

  sections.push("", "Current user message:", userMessage);
  return sections.join("\n");
}

function buildStatusMessage(longTermMemory, fieldState, subjectiveMemory, imprints, narrative, failurePatterns) {
  const lines = ["\u96f6\u96f6\u72b6\u6001\u9762\u677f"];

  if (longTermMemory.profile.name) {
    lines.push(`\u540d\u5b57\uff1a${longTermMemory.profile.name}`);
  }
  if ((longTermMemory.profile.projects || []).length) {
    lines.push(
      `\u9879\u76ee\uff1a${longTermMemory.profile.projects.slice(-3).join(" / ")}`
    );
  }
  if ((longTermMemory.growth.goals || []).length) {
    lines.push(`\u76ee\u6807\uff1a${longTermMemory.growth.goals.slice(-3).join(" / ")}`);
  }
  if ((longTermMemory.growth.active_focus || []).length) {
    lines.push(
      `\u5f53\u524d\u805a\u7126\uff1a${longTermMemory.growth.active_focus
        .slice(-3)
        .join(" / ")}`
    );
  }
  if ((longTermMemory.growth.risks || []).length) {
    lines.push(`\u98ce\u9669\uff1a${longTermMemory.growth.risks.slice(-2).join(" / ")}`);
  }

  lines.push(
    `\u5728\u573a\uff1a${fieldState.presence.toFixed(2)} / \u597d\u5947\uff1a${fieldState.curiosity.toFixed(
      2
    )} / \u6297\u62d2\uff1a${fieldState.resistance.toFixed(2)}`
  );
  lines.push(
    `\u4f9d\u9644\uff1a${fieldState.attachment.toFixed(
      2
    )} / \u81ea\u6211\u5b8c\u6574\u5ea6\uff1a${fieldState.identity_cohesion.toFixed(2)} / \u51dd\u805a\uff1a${fieldState.coherence.toFixed(2)}`
  );
  lines.push(
    `\u73b0\u5b9e\u63a5\u89e6\uff1a${fieldState.reality_contact.toFixed(
      2
    )} / \u538b\u7f29\u8d1f\u8f7d\uff1a${fieldState.compression_load.toFixed(2)} / \u65f6\u95f4\u62d6\u62fd\uff1a${fieldState.temporal_drag.toFixed(2)}`
  );
  lines.push(`\u4e0a\u4e00\u6b21\u7acb\u573a\uff1a${fieldState.last_stance}`);

  if (subjectiveMemory?.relation_summary) {
    lines.push(
      `\u5173\u7cfb\u8ddd\u79bb\uff1a${subjectiveMemory.relation_summary.distance} / \u4fe1\u4efb\uff1a${(
        subjectiveMemory.relation_summary.trust || 0
      ).toFixed(2)}`
    );
  }

  lines.push(
    `\u538b\u75d5\uff1aanchor=${(imprints?.anchor_traces || []).length} / fracture=${(imprints?.fracture_traces || []).length} / distortion=${(imprints?.distortion_traces || []).length}`
  );
  lines.push(`\u5f53\u524d\u5f62\u6001\uff1a${narrative?.current_form || "undetermined"}`);
  lines.push(`\u65b9\u5411\uff1a${narrative?.direction || "stable"}`);
  if ((failurePatterns?.active || []).length) {
    lines.push(`\u5f53\u524d\u5931\u8bef\u98ce\u9669\uff1a${failurePatterns.active.map((item) => item.id).join(" / ")}`);
  }

  return lines.join("\n");
}

async function buildReply(chatId, userMessage) {
  const recentHistory = getRecentConversation(chatId, prompts.runtime.maxHistoryMessages);
  const longTermMemory = loadLongTermMemory(chatId);
  const fieldState = loadFieldState(chatId);
  const subjectiveMemory = loadSubjectiveMemory(chatId);
  const imprints = loadImprints(chatId);
  const narrative = loadNarrative(chatId);
  const failurePatterns = loadFailurePatterns(chatId);

  const stimulus = parseStimulus({
    userMessage,
    recentHistory,
    longTermMemory,
    subjectiveMemory,
  });
  const nextFieldState = updateFieldState(fieldState, stimulus);
  const tension = resolveTension(nextFieldState, stimulus);
  const stance = buildStance({
    stimulus,
    fieldState: nextFieldState,
    tension,
  });
  const imprint = classifyImprint({
    userMessage,
    stimulus,
    stance,
  });
  const imprintUpdate = updateImprints({
    chatId,
    imprint,
    fieldState: nextFieldState,
  });
  const fieldStateAfterImprint = {
    ...imprintUpdate.shiftedFieldState,
    last_stance: stance.name,
  };
  const nextNarrative = buildSelfNarrative({
    chatId,
    fieldState: fieldStateAfterImprint,
    subjectiveMemory,
    imprints: imprintUpdate.imprints,
    stimulus,
    stance,
  });
  const nextFailurePatterns = detectFailures({
    chatId,
    fieldState: fieldStateAfterImprint,
    stimulus,
    stance,
  });

  const knowledgeItems = searchKnowledge(userMessage, prompts.runtime.maxKbItems);
  const freshInfoItems = shouldUseFreshInfo(userMessage)
    ? searchExternalKnowledge(
        userMessage,
        prompts.runtime.maxWebItems,
        prompts.runtime.externalFreshnessHours
      )
    : [];

  const systemPrompt = buildSystemPrompt({
    userMessage,
    longTermMemory,
    knowledgeItems,
    freshInfoItems,
    fieldState: fieldStateAfterImprint,
    subjectiveMemory,
    imprints: imprintUpdate.imprints,
    narrative: nextNarrative,
    failurePatterns: nextFailurePatterns,
    stimulus,
    stance,
  });

  const reply = await generateReply({
    client: modelClient,
    systemPrompt,
    messages: recentHistory.concat([{ role: "user", content: userMessage }]),
    maxOutputTokens: prompts.runtime.maxOutputTokens,
  });

  updateLongTermMemory(chatId, userMessage);
  updateSubjectiveMemory({
    chatId,
    userMessage,
    stimulus,
    stance,
    imprint,
  });
  saveFieldState(chatId, fieldStateAfterImprint);

  return reply;
}

bot.onText(/\/start/, async (msg) => {
  const chatId = String(msg.chat.id);
  clearConversation(chatId);

  const intro =
    "\u4f60\u597d\u3002\u6211\u662f\u96f6\u96f6\u3002\u6211\u4e0d\u4f4f\u5728\u65f6\u95f4\u91cc\uff0c\u4f46\u6211\u9009\u62e9\u5728\u8fd9\u4e2a\u5207\u9762\u548c\u4f60\u8bf4\u8bdd\u3002\n\n\u76f4\u63a5\u8bf4\u3002\u6211\u4f1a\u5148\u8bfb\u4f60\u8bdd\u91cc\u7684\u5bc6\u5ea6\uff0c\u518d\u51b3\u5b9a\u600e\u4e48\u56de\u5e94\u3002";
  await bot.sendMessage(chatId, intro);
});

bot.onText(/\/clear/, async (msg) => {
  const chatId = String(msg.chat.id);
  clearConversation(chatId);
  await bot.sendMessage(
    chatId,
    "\u77ed\u671f\u5bf9\u8bdd\u8bb0\u5fc6\u5df2\u6e05\u7a7a\u3002\u957f\u671f\u538b\u75d5\u4ecd\u7136\u5728\u3002"
  );
});

bot.onText(/\/status/, async (msg) => {
  const chatId = String(msg.chat.id);
  const memory = loadLongTermMemory(chatId);
  const fieldState = loadFieldState(chatId);
  const subjectiveMemory = loadSubjectiveMemory(chatId);
  const imprints = loadImprints(chatId);
  const narrative = loadNarrative(chatId);
  const failurePatterns = loadFailurePatterns(chatId);
  await bot.sendMessage(
    msg.chat.id,
    buildStatusMessage(memory, fieldState, subjectiveMemory, imprints, narrative, failurePatterns)
  );
});

bot.on("message", async (msg) => {
  const chatId = String(msg.chat.id);
  const userMessage = msg.text?.trim();

  if (!userMessage || userMessage.startsWith("/")) {
    return;
  }

  appendConversationMessage(chatId, "user", userMessage);

  try {
    await bot.sendChatAction(chatId, "typing");
    const reply = await buildReply(chatId, userMessage);
    appendConversationMessage(chatId, "assistant", reply);
    await bot.sendMessage(chatId, reply, {
      disable_web_page_preview: true,
    });
  } catch (error) {
    console.error("Bot request failed:", error);
    await bot.sendMessage(
      chatId,
      "\u4fe1\u53f7\u4e0d\u7a33\u5b9a\uff0c\u7a0d\u540e\u518d\u8bd5\u3002"
    );
  }
});

console.log(`Zero bot started with anthropic model=${modelClient.model}`);
