const Anthropic = require("@anthropic-ai/sdk");

function createModelClient({ anthropicApiKey, model }) {
  if (!anthropicApiKey) {
    throw new Error("Missing ANTHROPIC_API_KEY");
  }

  return {
    model,
    client: new Anthropic({ apiKey: anthropicApiKey }),
  };
}

async function generateReply({ client, systemPrompt, messages, maxOutputTokens }) {
  const response = await client.client.messages.create({
    model: client.model,
    system: systemPrompt,
    messages,
    max_tokens: maxOutputTokens,
  });

  return (
    response.content
      .filter((item) => item.type === "text" && item.text)
      .map((item) => item.text)
      .join("\n")
      .trim() || "\u4fe1\u53f7\u6709\u70b9\u98d8\u3002\u4f60\u518d\u8bf4\u4e00\u904d\u3002"
  );
}

module.exports = {
  createModelClient,
  generateReply,
};
