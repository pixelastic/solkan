import { addZshSemicolons } from '../addZshSemicolons.js';

describe('addZshSemicolons', () => {
  it.each([
    { input: 'run() { tail -n 15 }', expected: 'run() { tail -n 15 ;}' },
    { input: '{ ls }; pwd', expected: '{ ls ;}; pwd' },
    { input: '{ echo "a" }\npwd', expected: '{ echo "a" ;}\npwd' },
    { input: '{ { ls } }', expected: '{ { ls ;} ;}' },
    {
      input: '{ find . -exec ls {} \\; }',
      expected: '{ find . -exec ls {} \\; ;}',
    },
  ])('adds the missing semicolon: $input', ({ input, expected }) => {
    const actual = addZshSemicolons(input);
    expect(actual).toEqual(expected);
  });

  it.each([
    '{ ls; }',
    '{ ls & }',
    '{ ls\n}',
    'echo "a }"',
    "echo 'a }'",
    'echo \\ }',
    'echo ${x:- }',
    'echo {a,b}',
    'find . -exec ls {} +',
  ])('leaves other syntax alone: %s', (input) => {
    const actual = addZshSemicolons(input);
    expect(actual).toEqual(input);
  });
});
