/**
 * Crawlers that bring no visitors: model-training collectors and commercial
 * SEO scrapers. Search engines and AI search assistants are not listed.
 * robots.txt asks them to stay away (lib/seo/crawl.ts) and the middleware
 * refuses them (lib/bots/access.ts).
 */
export const UNWANTED_CRAWLERS = [
  "GPTBot",
  "CCBot",
  "ClaudeBot",
  "anthropic-ai",
  "Bytespider",
  "Amazonbot",
  "meta-externalagent",
  "FacebookBot",
  "Diffbot",
  "Omgilibot",
  "ImagesiftBot",
  "cohere-ai",
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
  "BLEXBot",
  "PetalBot",
];
