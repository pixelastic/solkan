import { _ } from 'golgoth';
import { parse } from 'unbash';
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
 * @returns {Array<string>} Array of simple commands
 */
export function extractSimpleCommands(commandLine) {
  const functionNames = [];
  const simpleCommands = collectSimpleCommands(commandLine, functionNames);

  // Calls to a function defined anywhere in the command line are dropped, as
  // its body is already validated. Scope and definition order are ignored.
  return _.reject(simpleCommands, (cmd) =>
    functionNames.includes(cmd.split(/[\s<>]/)[0]),
  );
}

/**
 * Collect the simple commands of a command line, function calls included
 * @param {string} commandLine - The command line to parse
 * @param {Array<string>} functionNames - Filled with the defined function names
 * @returns {Array<string>} Array of simple commands
 */
function collectSimpleCommands(commandLine, functionNames) {
  const ast = parse(commandLine);

  if (!ast.commands.length) {
    return [commandLine];
  }

  const results = [];
  walkCommandAST(commandLine, ast.commands, {
    onCommand(node) {
      const commandName = node.name.text;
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
      results.push(...collectSimpleCommands(innerString, functionNames));
    },
    onXargs(node, innerString) {
      results.push(...collectSimpleCommands(innerString, functionNames));
    },
    onRtk(node, innerString) {
      results.push(...collectSimpleCommands(innerString, functionNames));
    },
    onSubstitution(node, innerCommandLine) {
      results.push(...collectSimpleCommands(innerCommandLine, functionNames));
    },
  });

  return _.filter(results, (cmd) => !cmd.startsWith('['));
}
