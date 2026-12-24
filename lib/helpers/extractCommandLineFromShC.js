import { _ } from 'golgoth';

/**
 * Extract command string from sh -c node
 * @param {string} commandLine - The full command line
 * @param {object} node - The sh Command node
 * @returns {string|null} The command string to parse, or null if no -c flag found
 */
export function extractCommandLineFromShC(commandLine, node) {
  // Unlike suffix, args does not contain redirections
  const { args } = node;
  if (_.isEmpty(args)) {
    return null;
  }

  const cFlagIndex = _.findIndex(args, (entry) => {
    const { text } = entry;
    return text.startsWith('-') && !text.startsWith('--') && text.includes('c');
  });
  if (cFlagIndex === -1) {
    return null;
  }

  return args[cFlagIndex + 1]?.value ?? null;
}
