// Parts of a command line where a closing brace never ends a group: escaped
// characters, quoted strings and parameter expansions
const IGNORED = /\\.|'[^']*'|"(?:\\.|[^"\\])*"|\$\{[^{}]*\}/.source;

// A closing brace standing as its own word, with no separator before it
const UNSEPARATED_BRACE = /(?<=(?:[^;&{\s\\]|\\[;&{])[ \t]+)\}(?=$|[\s;&|)<>])/
  .source;

/**
 * Add the semicolons that zsh allows to omit before a closing brace, like in
 * { ls }, so a bash parser can read it
 * @param {string} commandLine - The zsh command line
 * @returns {string} The command line with the semicolons added
 */
export function addZshSemicolons(commandLine) {
  return commandLine.replace(
    new RegExp(`${IGNORED}|(${UNSEPARATED_BRACE})`, 'g'),
    (match, brace) => (brace ? ';}' : match),
  );
}
