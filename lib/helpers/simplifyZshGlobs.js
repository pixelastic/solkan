import { _ } from 'golgoth';

// Parts of a command line where parentheses are never glob qualifiers: escaped
// characters, quoted strings and arithmetic expressions
const IGNORED = /\\.|'[^']*'|"(?:\\.|[^"\\])*"|\$?\(\(.*?\)\)/.source;

// Stands for a path alternation, like a/(x|y). Its * makes it a glob, so
// qualifiers can follow it
export const ALTERNATION_MARKER = '*__zshAlternation__';

// A group of plain names after a slash. Nothing broader, so that $(…) and
// subshells stay visible to the parser
const ALTERNATION = /(?<=\/)\([\w.-]+(?:\|[\w.-]+)+\)/.source;

// A glob pattern or a literal path, immediately followed by a group in
// parentheses. No = in a literal path, so that assignments stay untouched
const GLOB = /(?:(?:[*?]|\[[^\]\s]*\])[^\s'"`()|;&<>$]*|\/[^\s'"`()|;&<>$=]*)/
  .source;
const GROUP = /\((?:'[^']*'|"[^"]*"|[^'"()|])+\)/.source;

// Qualifiers that run code: e:'cmd': (also [], {} and <>) and +function
const CODE_QUALIFIER =
  /[oO]?(?:e(?::([^:]*):|\[([^\]]*)\]|\{([^}]*)\}|<([^>]*)>)|\+(\w+))/.source;

// Qualifiers that only filter, sort or modify the matching filenames
const SAFE_QUALIFIER = [
  /^#q/,
  /[amc][Mwhmsd]?[-+]?\d+/,
  /L[kKmMpP]?[-+]?\d+/,
  /l[-+]?\d+/,
  /[oO][nLlamcdN]/,
  /\[-?\d+(?:,-?\d+)?\]/,
  /:[aAehlrtu]/,
  /%[bc]?/,
  /[/.@=p*rwxAIERWXsStFUGNDMTn^,-]/,
]
  .map((regex) => regex.source)
  .join('|');

/**
 * Remove the zsh glob qualifiers of a command line and replace its path
 * alternations with ALTERNATION_MARKER, so a bash parser can read it
 * @param {string} commandLine - The zsh command line
 * @returns {object} { commandLine, code, unknown }: the simplified command line,
 * the code run by the qualifiers, and the globs with unknown qualifiers
 */
export function simplifyZshGlobs(commandLine) {
  const code = [];
  const unknown = [];

  const withoutAlternations = commandLine.replace(
    new RegExp(`${IGNORED}|(${ALTERNATION})`, 'g'),
    (match, alternation) => (alternation ? ALTERNATION_MARKER : match),
  );

  const simplified = withoutAlternations.replace(
    new RegExp(`${IGNORED}|(${GLOB})(${GROUP})`, 'g'),
    (match, glob, group) => {
      if (!glob) {
        return match;
      }

      const body = group.slice(1, -1);
      const qualifiers = new RegExp(`${CODE_QUALIFIER}|${SAFE_QUALIFIER}`, 'g');
      // Anything left once the known qualifiers are removed is unknown
      if (body.replace(qualifiers, '') !== '') {
        unknown.push(match);
        return match;
      }

      _.each([...body.matchAll(qualifiers)], ([, ...captures]) => {
        const inner = _.find(captures, _.isString);
        if (inner) {
          code.push(inner.replace(/^(['"])(.*)\1$/, '$2'));
        }
      });
      return glob;
    },
  );

  return { commandLine: simplified, code, unknown };
}
