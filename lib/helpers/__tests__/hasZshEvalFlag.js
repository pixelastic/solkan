import { hasZshEvalFlag } from '../hasZshEvalFlag.js';

describe('hasZshEvalFlag', () => {
  it.each([
    '${(e)x}',
    '${(fe)x}',
    '${(@e)x}',
    '${=(e)x}',
    '${(j:):e)x}',
    '${(l:5::0:e)x}',
    '${x:-${(e)y}}',
    '${${(e)x}}',
  ])('is true: %s', (input) => {
    const actual = hasZshEvalFlag(input);
    expect(actual).toBe(true);
  });

  it.each([
    '${x}',
    '${(f)x}',
    '${(s.e.)x}',
    '${(j:e:)x}',
    '${(l:5::e:)x}',
    '${x:-(e)}',
    '${x/(e)/y}',
  ])('is false: %s', (input) => {
    const actual = hasZshEvalFlag(input);
    expect(actual).toBe(false);
  });
});
