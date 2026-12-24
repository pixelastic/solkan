import { _ } from 'golgoth';

// Short script options that take a separate value
const SHORT_OPTIONS_WITH_VALUE = 'cEoIOBTm';
// Long script options that take a separate value (when not using =)
const LONG_OPTIONS_WITH_VALUE = [
  '--command',
  '--echo',
  '--output-limit',
  '--log-in',
  '--log-out',
  '--log-io',
  '--log-timing',
  '--logging-format',
];

/**
 * Build the result for the argument following a -c flag
 * @param {object} argNode - The argument AST node, if any
 * @returns {object|null} { innerString, argNode }, or null if no argument
 */
function toResult(argNode) {
  if (!argNode) {
    return null;
  }
  return { innerString: argNode.value, argNode };
}

/**
 * Extract the command string from a script -c node
 * @param {string} commandLine - The full command line
 * @param {object} node - The script Command node
 * @returns {object|null} { innerString, argNode }, or null if no usable -c found
 */
export function extractCommandLineFromScriptC(commandLine, node) {
  // Unlike suffix, args does not contain redirections
  const { args } = node;
  if (_.isEmpty(args)) {
    return null;
  }

  for (let i = 0; i < args.length; i++) {
    const { value } = args[i];

    if (value.startsWith('--')) {
      if (value === '--command') {
        return toResult(args[i + 1]);
      }
      // --command=foo has no separate node to rewrite
      if (value.startsWith('--command=')) {
        return null;
      }
      if (LONG_OPTIONS_WITH_VALUE.includes(value)) {
        i++;
      }
      continue;
    }

    if (!value.startsWith('-') || value.length === 1) {
      continue;
    }

    // Combined short flags: -qc, -qec, -O file
    for (let j = 1; j < value.length; j++) {
      const flag = value[j];
      if (!SHORT_OPTIONS_WITH_VALUE.includes(flag)) {
        continue;
      }
      const isLast = j === value.length - 1;
      if (flag === 'c') {
        // -cfoo has no separate node to rewrite
        return isLast ? toResult(args[i + 1]) : null;
      }
      if (isLast) {
        i++;
      }
      break;
    }
  }

  return null;
}
