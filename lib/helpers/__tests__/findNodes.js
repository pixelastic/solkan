import { _ } from 'golgoth';
import { parse } from 'unbash';
import { findNodes } from '../findNodes.js';

describe('findNodes', () => {
  it.each([
    'echo $(a)',
    'echo "${x:-$(a)}"',
    'echo $((1 + $(a)))',
    '(( $(a) ))',
    'for ((i=$(a);;)); do b; done',
    'x=($(a))',
    'x[$(a)]=1',
    'ls > $(a)',
  ])('finds the nested node: %s', (input) => {
    const actual = findNodes(parse(input), [
      'CommandExpansion',
      'ArithmeticCommandExpansion',
    ]);
    expect(actual).not.toHaveLength(0);
  });

  it('does not search inside a matching node', () => {
    const actual = findNodes(parse('echo $(a $(b))'), ['CommandExpansion']);
    expect(_.chain(actual).map('text').uniq().value()).toEqual(['$(a $(b))']);
  });
});
