// @ts-check

/**
 * Parses article IDs in text (e.g. [7338053]) and maps them to ordered citation objects.
 * The backend now embeds article IDs directly in the text instead of URLs.
 *
 * @param {string} text - The text containing article ID citations like [7338053]
 * @param {Array<any>} citations - Array of citation objects from the backend (each has an `id` field)
 * @returns {{parsedText: string, orderedCitations: Array<any>}}
 */
export const parseUrlsAndCreateCitations = (text, citations = []) => {

  // Regex to match bracketed article IDs — 5+ digit numbers to avoid collision with
  // markdown list numbering like [1] or [2].
  const articleIdRegex = /\[(\d{5,})\]/g;

  const orderedCitations = [];
  const idToIndexMap = new Map(); // articleId (string) -> 1-based display index

  // First pass: collect all unique article IDs in order of first appearance
  let match;
  while ((match = articleIdRegex.exec(text)) !== null) {
    const articleId = match[1]; // string form of the ID
    if (!idToIndexMap.has(articleId)) {
      const displayIndex = orderedCitations.length + 1;
      idToIndexMap.set(articleId, displayIndex);

      // Find the matching citation from the backend by numeric id
      const matchingCitation = citations.find(
        c => String(c.id) === articleId
      );

      if (matchingCitation) {
        orderedCitations.push(matchingCitation);
      } else {
        console.warn(`Citation not found for article ID: ${articleId}`);
        orderedCitations.push({
          id: Number(articleId),
          title: `Article ${articleId}`,
          name: 'Unknown Source',
          published_date: new Date().toISOString(),
          url: null,
        });
      }
    }
  }

  // Second pass: replace each [articleId] with its 1-based display index [N]
  // so that the downstream formatMarkdownWithCitations turns it into a superscript.
  const parsedText = text.replace(articleIdRegex, (_, articleId) => {
    const index = idToIndexMap.get(articleId);
    return index !== undefined ? `[${index}]` : `[${articleId}]`;
  });

  return { parsedText, orderedCitations };
};