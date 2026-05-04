// @ts-check

/**
 * Parses article IDs in text (e.g. [7338053]) and maps them to ordered citation objects.
 * The backend now embeds article IDs directly in the text instead of URLs.
 *
 * When an ID in the text has no corresponding entry in the `citations` array,
 * this function calls `getArticleDetails` to fetch the metadata from the API.
 *
 * @param {string} text - The text containing article ID citations like [7338053]
 * @param {Array<any>} citations - Array of citation objects from the backend (each has an `id` field)
 * @param {function|null} getArticleDetails - Optional async function (articleId) => metadata | null
 * @returns {Promise<{parsedText: string, orderedCitations: Array<any>}>}
 */
export const parseUrlsAndCreateCitations = async (text, citations = [], getArticleDetails = null) => {

  // Regex to match bracketed article IDs — 5+ digit numbers to avoid collision with
  // markdown list numbering like [1] or [2].
  const articleIdRegex = /\[(\d{5,})\]/g;

  const orderedCitations = [];
  const idToIndexMap = new Map(); // articleId (string) -> 1-based display index

  // Collect all unique article IDs in order of first appearance
  const articleIds = [];
  let match;
  while ((match = articleIdRegex.exec(text)) !== null) {
    const articleId = match[1];
    if (!idToIndexMap.has(articleId)) {
      articleIds.push(articleId);
      idToIndexMap.set(articleId, null); // placeholder; index assigned below
    }
  }

  // Resolve each unique ID to a citation object
  for (const articleId of articleIds) {
    const displayIndex = orderedCitations.length + 1;
    idToIndexMap.set(articleId, displayIndex);

    // First, try to find the matching citation in the provided array
    const matchingCitation = citations.find(c => String(c.id) === articleId);

    if (matchingCitation) {
      orderedCitations.push(matchingCitation);
    } else {
      // Not found in the array — attempt to fetch from API
      console.warn(`[citationParser] Citation not found in array for ID: ${articleId}. Fetching from API...`);

      let fetchedCitation = null;
      if (typeof getArticleDetails === 'function') {
        try {
          const result = await getArticleDetails(articleId);
          if (result) {
            // Normalise the API response into our Citation shape
            fetchedCitation = {
              id: result.id ?? Number(articleId),
              title: result.title ?? `Article ${articleId}`,
              url: result.url ?? null,
              published_date: result.published_date ?? new Date().toISOString(),
            };
            console.log(`[citationParser] Fetched citation metadata for ID ${articleId}:`, fetchedCitation);
          }
        } catch (err) {
          console.error(`[citationParser] Failed to fetch article details for ID ${articleId}:`, err);
        }
      }

      // Fall back to a stub only when the API call also fails / is not provided
      orderedCitations.push(
        fetchedCitation ?? {
          id: Number(articleId),
          title: `Article ${articleId}`,
          published_date: new Date().toISOString(),
          url: null,
        }
      );
    }
  }

  // Replace each [articleId] with its 1-based display index [N]
  // so that the downstream formatMarkdownWithCitations turns it into a superscript.
  const parsedText = text.replace(articleIdRegex, (_, articleId) => {
    const index = idToIndexMap.get(articleId);
    return index !== undefined ? `[${index}]` : `[${articleId}]`;
  });

  return { parsedText, orderedCitations };
};