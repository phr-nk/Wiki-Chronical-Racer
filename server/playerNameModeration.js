// Basic profanity moderation for public leaderboard display names.
const disallowedWords = new Set(['fuck', 'fucking', 'shit', 'bitch', 'asshole', 'cunt', 'bastard', 'dick']);

export function hasDisallowedLanguage(name) {
  const words = name.normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u);
  return words.some((word) => disallowedWords.has(word));
}
