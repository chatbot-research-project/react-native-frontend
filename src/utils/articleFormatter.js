/**
 * Utility to format/clean article details for the Article Screen.
 */

const AUTHOR_PLACEHOLDER = "Jurnalis Terpercaya";

/**
 * Returns a cleaned HTML/text string without the "MANADOPOST.ID--" branding prefix.
 * @param {string} content 
 * @returns {string}
 */
export const cleanArticleContent = (content) => {
  if (!content) return '';
  // Removes "MANADOPOST.ID--", "MANADOPOST.ID --", "MANADOPOST.ID-", etc.
  // Using a regex to catch different amounts of spaces or dashes
  return content.replace(/MANADOPOST\.ID\s*-*\s*/gi, '');
};

/**
 * Returns a static placeholder name for the article author.
 * @returns {string}
 */
export const getPlaceholderAuthor = () => {
  return AUTHOR_PLACEHOLDER;
};

/**
 * Formats the published ISO date string into "DD-MM-YYYY HH:mm"
 * @param {string} dateString 
 * @returns {string} 
 */
export const formatPublishedDate = (dateString) => {
  if (!dateString) return '';
  const parts = dateString.split('T');
  if (parts.length === 2) {
    // Parse the date (YYYY-MM-DD to DD-MM-YYYY)
    const dateArr = parts[0].split('-');
    let formattedDate = parts[0];
    if (dateArr.length === 3) {
      formattedDate = `${dateArr[2]}-${dateArr[1]}-${dateArr[0]}`;
    }

    // Parse the time (HH:mm:ss.xxxZ to HH:mm)
    let timePart = parts[1].split('+')[0].split('-')[0].split('Z')[0].split('.')[0];
    const timeArr = timePart.split(':');
    if (timeArr.length >= 2) {
      timePart = `${timeArr[0]}:${timeArr[1]}`;
    }
    
    return `${formattedDate} ${timePart}`;
  }
  return dateString;
};

/**
 * Process the entire article object and returns a formatted version.
 * @param {object} article 
 * @returns {object} Formatted article
 */
export const formatArticleDetail = (article) => {
  if (!article) return null;

  return {
    ...article,
    content: cleanArticleContent(article.content),
    published_date: formatPublishedDate(article.published_date),
    // Replace the original author(s) with our standard placeholder
    author: [{ name: getPlaceholderAuthor() }]
  };
};
