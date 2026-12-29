import { _ } from 'golgoth';
import { parse } from 'unbash';
import { findNodes } from './findNodes.js';

/**
 * Replace the heredoc bodies of a command line with placeholders. They are plain
 * text, so their quotes and parentheses must not be read as shell syntax
 * @param {string} commandLine - The command line to mask
 * @returns {object} { commandLine, restore }: the masked command line, and the
 * function putting the bodies back into a string
 */
export function maskHereDocBodies(commandLine) {
  const bodies = _.chain(findNodes(parse(commandLine), ['HereDocBody']))
    .filter(({ pos, end }) => end > pos)
    .uniqBy('pos')
    .sortBy('pos')
    .value();

  // Replaced from the end, so that the earlier positions stay valid
  const masked = _.reduceRight(
    bodies,
    (result, { pos, end }, index) =>
      `${result.slice(0, pos)}\0${index}\0${result.slice(end)}`,
    commandLine,
  );

  const restore = (input) =>
    input.replace(/\0(\d+)\0/g, (match, index) => {
      const { pos, end } = bodies[index];
      return commandLine.slice(pos, end);
    });

  return { commandLine: masked, restore };
}
