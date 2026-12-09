export type {
  LlmGenerateRequest,
  LlmGenerateResponse,
  LlmProviderAdapter,
  LlmProviderId,
  ResearchNote,
  ResearchProvider,
} from './types.js';
export {
  LocalNotesResearchProvider,
  ingestResearchNotesIntoBrief,
} from './research/local-notes.provider.js';
export {
  buildContextPacket,
  formatContextPacketMarkdown,
  type ContextPacket,
} from './context-packet.js';
export { GeminiLlmAdapter } from './providers/gemini.adapter.js';
export { OpenAiLlmAdapter } from './providers/openai.adapter.js';
export { AnthropicLlmAdapter } from './providers/anthropic.adapter.js';
export { OpenRouterLlmAdapter } from './providers/openrouter.adapter.js';
export {
  extractJsonFromText,
  generateValidatedJson,
  getLlmProvider,
  listLlmProviders,
} from './registry.js';
