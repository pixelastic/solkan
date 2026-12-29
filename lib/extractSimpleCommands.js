import { _ } from 'golgoth';
import { parse } from 'unbash';
import { addZshSemicolons } from './helpers/addZshSemicolons.js';
import { findNodes } from './helpers/findNodes.js';
import { hasZshEvalFlag } from './helpers/hasZshEvalFlag.js';
import { maskHereDocBodies } from './helpers/maskHereDocBodies.js';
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
 * @param {string} rawCommandLine - The command line to parse
 * @param {Array<string>} functionNames - Filled with the defined function names
 * @param {object} report - Gets parseError: true if any part fails to parse
 * @returns {Array<string>} Array of simple commands
 */
function collectSimpleCommands(rawCommandLine, functionNames, report) {
  // The command line is read as zsh, but unbash only knows bash, so glob
  // qualifiers are removed first and omitted semicolons are added
  // Heredoc bodies are hidden meanwhile, as they are not shell syntax
  const { commandLine: maskedCommandLine, restore } =
    maskHereDocBodies(rawCommandLine);
  const simplified = simplifyZshGlobs(addZshSemicolons(maskedCommandLine));
  const commandLine = restore(simplified.commandLine);
  const { code, unknown } = simplified;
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

  // The (e) flag runs the substitutions of a value
  const evalCommands = _.chain(findNodes(ast, ['ParameterExpansion']))
    .filter(({ text }) => hasZshEvalFlag(text))
    .uniqBy('pos')
    .flatMap(({ text }) => {
      const commands = collectEvalCommands(text, functionNames);
      // Nothing to check, but the value can run anything
      if (_.isEmpty(commands)) {
        report.parseError = true;
      }
      return commands;
    })
    .value();
  const extraCommands = [...qualifierCommands, ...evalCommands];

  if (!ast.commands.length) {
    return [commandLine, ...extraCommands];
  }

  // Commands found, with their position to list them in source order
  const found = [];
  // Suffixes of prefix commands, collected apart with their substitutions
  const prefixedSpans = [];
  const addCommands = (pos, commands) => found.push({ pos, commands });
  const collectInner = (innerCommandLine, pos) => {
    addCommands(
      pos,
      collectSimpleCommands(innerCommandLine, functionNames, report),
    );
  };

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
        const start = node.suffix[0].pos;
        prefixedSpans.push({ start, end: node.end });
        collectInner(commandLine.substring(start, node.end), start);
        return;
      }
      addCommands(node.pos, [commandLine.substring(node.name.pos, node.end)]);
    },
    onFunction(node) {
      functionNames.push(node.name.text);
    },
    onShC(node, innerString, argNode) {
      collectInner(innerString, argNode.pos);
    },
    onXargs(node, innerString, span) {
      collectInner(innerString, span.start);
    },
    onRtk(node, innerString, span) {
      collectInner(innerString, span.start);
    },
    onSubstitution(innerCommandLine, { start }) {
      if (_.some(prefixedSpans, (s) => start >= s.start && start < s.end)) {
        return;
      }
      collectInner(innerCommandLine, start);
    },
  });

  const results = _.chain(found).sortBy('pos').flatMap('commands').value();

  // Alternations are reported as a plain wildcard
  return _.map(
    [..._.filter(results, (cmd) => !cmd.startsWith('[')), ...extraCommands],
    (cmd) => cmd.replaceAll(ALTERNATION_MARKER, '*'),
  );
}

/**
 * Collect the commands written in an expansion using the (e) flag, even escaped
 * or quoted
 * @param {string} text - The expansion text
 * @param {Array<string>} functionNames - Filled with the defined function names
 * @returns {Array<string>} Array of simple commands
 */
function collectEvalCommands(text, functionNames) {
  // Read as a heredoc body, where only substitutions matter. Without the $ of
  // ${, the expansions are plain text and cannot hide them
  const body = text.replace(/\\([$`\\])/g, '$1').replaceAll('${', '{');
  return collectSimpleCommands(
    `: <<__eval__\n${body}\n__eval__`,
    functionNames,
    {},
  );
}
