/**
 * Get the inner command line of a substitution, without its delimiters
 * @param {string} text - The substitution text, as $(…), <(…), >(…) or `…`
 * @returns {string} The inner command line
 */
export function getInnerCommandLine(text) {
  if (!text.startsWith('`')) {
    return text.slice(2, -1);
  }
  // Inside backticks, a backslash escapes only $, ` and \
  return text.slice(1, -1).replace(/\\([$`\\])/g, '$1');
}
