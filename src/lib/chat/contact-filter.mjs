const emailPattern = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const linkPattern =
  /(https?:\/\/|www\.|wa\.me|t\.me|linktr\.ee|instagram\.com|facebook\.com|tiktok\.com|telegram\.me|discord\.gg)/i;
const handlePattern = /(^|[\s([{])@[a-z0-9_.]{3,}/i;
const contactPhrasePattern =
  /\b(?:whats\s?app|telegram|email me|call me|text me|dm me|my (?:phone|number|email)|contact me)\b/i;
const phonePattern = /(?:\+?\d[\d\s()./-]{7,}\d)/g;
const zeroWidthCharacters = /[\u200B-\u200D\uFEFF]/g;

export function containsContactDetails(message) {
  const normalized = message.replace(zeroWidthCharacters, "").trim();
  if (
    emailPattern.test(normalized) ||
    linkPattern.test(normalized) ||
    handlePattern.test(normalized) ||
    contactPhrasePattern.test(normalized)
  ) {
    return true;
  }

  for (const match of normalized.matchAll(phonePattern)) {
    const digits = match[0].replace(/\D/g, "").length;
    if (digits >= 10 && digits <= 15) return true;
  }
  return false;
}

export const contactSharingNotice =
  "For safety, chat messages cannot contain contact details or off-platform links. Photo and voice-note attachments stay private until a moderator reviews them.";
