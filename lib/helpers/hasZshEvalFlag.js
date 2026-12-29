import { _ } from 'golgoth';

// The string argument of a flag, between a pair of delimiters. Each occurrence
// needs its own group name
const argument = (name) =>
  `(?:\\[[^\\]]*\\]|\\{[^}]*\\}|<[^>]*>|\\([^)]*\\)|(?<${name}>[^\\w\\s([{<])(?:(?!\\k<${name}>)[\\s\\S])*\\k<${name}>)`;

// A flag taking arguments, which can hold any letter and parentheses
const FLAG_WITH_ARGUMENTS = `[jsgIZ_]${argument('single')}|[lr](?:${argument('repeated')}){1,3}`;

/**
 * Check if a parameter expansion uses the zsh (e) flag, which runs the
 * substitutions held by the value
 * @param {string} text - The expansion text, nested expansions included
 * @returns {boolean} True if any expansion has the flag
 */
export function hasZshEvalFlag(text) {
  const flagGroups = text.matchAll(
    new RegExp(`\\$\\{[=^~#+]*\\(((?:${FLAG_WITH_ARGUMENTS}|[^)])*)\\)`, 'g'),
  );
  return _.some([...flagGroups], ([, flags]) =>
    flags.replace(new RegExp(FLAG_WITH_ARGUMENTS, 'g'), '').includes('e'),
  );
}
