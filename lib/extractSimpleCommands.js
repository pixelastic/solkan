import { _ } from 'golgoth';
import { parse } from 'unbash';
import { addZshSemicolons } from './helpers/addZshSemicolons.js';
import {
  ALTERNATION_MARKER,
  simplifyZshGlobs,
} from './helpers/simplifyZshGlobs.js';
import { SHELL_COMMANDS, walkCommandAST } from './walkCommandAST.js';

// Re-export for external consumers
export { SHELL_COMMANDS };

// Transparent prefix commands stripped before analyzing the real command
export const PREFIX_COMMANDS = ['time'];

// Shell builtins that are always allowed and filtered from results
export const SHELL_BUILTINS = [
  ':',
  'break',
  'continue',
  'true',
  'false',
  'return',
];

/**
 * Extract all simple commands from a command line
 * @param {string} commandLine - The command line to parse
 * @param {object} [report] - Gets parseError: true if any part fails to parse
 * @returns {Array<string>} Array of simple commands
 */
export function extractSimpleCommands(commandLine, report = {}) {
  const functionNames = [];
  const simpleCommands = collectSimpleCommands(
    commandLine,
    functionNames,
    report,
  );

  // Calls to a function defined anywhere in the command line are dropped, as
  // its body is already validated. Scope and definition order are ignored.
  return _.reject(simpleCommands, (cmd) =>
    functionNames.includes(cmd.split(/[\s<>]/)[0]),
  );
}

/**
 * Collect the simple commands of a command line, function calls included
 * @param {string} commandLine - The command line to parse
 * @param rawCommandLine
 * @param {Array<string>} functionNames - Filled with the defined function names
 * @param {object} report - Gets parseError: true if any part fails to parse
 * @returns {Array<string>} Array of simple commands
 */
function collectSimpleCommands(rawCommandLine, functionNames, report) {
  // The command line is read as zsh, but unbash only knows bash, so glob
  // qualifiers are removed first and omitted semicolons are added
  const { commandLine, code, unknown } = simplifyZshGlobs(
    addZshSemicolons(rawCommandLine),
  );
  // Commands run by the qualifiers, and unknown ones, so that they are not
  // silently allowed
  const qualifierCommands = [
    ..._.flatMap(code, (line) =>
      collectSimpleCommands(line, functionNames, report),
    ),
    ...unknown,
  ];
  const ast = parse(commandLine);
  // Commands can be missing from a partial AST, so the list is not reliable
  if (ast.errors) {
    report.parseError = true;
  }

  if (!ast.commands.length) {
    return [commandLine, ...qualifierCommands];
  }

  const results = [];
  walkCommandAST(commandLine, ast.commands, {
    onCommand(node) {
      const commandName = node.name.text;
      // The command run by /bin/(a|b) cannot be checked
      if (commandName.includes(ALTERNATION_MARKER)) {
        report.parseError = true;
      }
      // Shell builtins are always allowed — skip them
      if (SHELL_BUILTINS.includes(commandName)) {
        return;
      }
      // time echo hello → recurse on suffix
      if (PREFIX_COMMANDS.includes(commandName)) {
        results.push(
          ...collectSimpleCommands(
            commandLine.substring(node.suffix[0].pos, node.end),
            functionNames,
            report,
          ),
        );
        return;
      }
      results.push(commandLine.substring(node.name.pos, node.end));
    },
    onFunction(node) {
      functionNames.push(node.name.text);
    },
    onShC(node, innerString) {
      results.push(
        ...collectSimpleCommands(innerString, functionNames, report),
      );
    },
    onXargs(node, innerString) {
      results.push(
        ...collectSimpleCommands(innerString, functionNames, report),
      );
    },
    onRtk(node, innerString) {
      results.push(
        ...collectSimpleCommands(innerString, functionNames, report),
      );
    },
    onSubstitution(node, innerCommandLine) {
      results.push(
        ...collectSimpleCommands(innerCommandLine, functionNames, report),
      );
    },
  });

  // Alternations are reported as a plain wildcard
  return _.map(
    [..._.filter(results, (cmd) => !cmd.startsWith('[')), ...qualifierCommands],
    (cmd) => cmd.replaceAll(ALTERNATION_MARKER, '*'),
  );
}
