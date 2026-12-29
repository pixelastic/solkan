import { ALTERNATION_MARKER, simplifyZshGlobs } from '../simplifyZshGlobs.js';

describe('simplifyZshGlobs', () => {
  it.each([
    { input: 'ls *.jsonl(N.m-10)', commandLine: 'ls *.jsonl' },
    { input: 'ls **/*(.om[1])', commandLine: 'ls **/*' },
    { input: 'ls a?(/) [ab](N:t) *(#qN)', commandLine: 'ls a? [ab] *' },
    { input: 'ls $fpath/zsh-test(N)', commandLine: 'ls $fpath/zsh-test' },
  ])('removes harmless qualifiers: $input', ({ input, commandLine }) => {
    const actual = simplifyZshGlobs(input);
    expect(actual).toEqual({ commandLine, code: [], unknown: [] });
  });

  it.each([
    { input: "ls *(N.e:'wget a.com':)", code: ['wget a.com'] },
    { input: 'ls *(e{"wget a.com"})', code: ['wget a.com'] },
    { input: 'ls *(oe[wget a.com])', code: ['wget a.com'] },
    { input: 'ls *(+check)', code: ['check'] },
    { input: 'ls *(o+check.)', code: ['check'] },
  ])('extracts the code: $input', ({ input, code }) => {
    const actual = simplifyZshGlobs(input);
    expect(actual).toEqual({ commandLine: 'ls *', code, unknown: [] });
  });

  it.each([{ input: "ls /tmp/a(e:'wget a.com':)", code: ['wget a.com'] }])(
    'extracts the code of a literal path: $input',
    ({ input, code }) => {
      const actual = simplifyZshGlobs(input);
      expect(actual).toEqual({ commandLine: 'ls /tmp/a', code, unknown: [] });
    },
  );

  it('reports unknown qualifiers and keeps them', () => {
    const actual = simplifyZshGlobs('ls *(zzz)');
    expect(actual).toEqual({
      commandLine: 'ls *(zzz)',
      code: [],
      unknown: ['*(zzz)'],
    });
  });

  it.each([
    { input: 'ls a/(x|y)', commandLine: 'ls a/ALT' },
    { input: 'ls a/*/bin/(x|y)(N)', commandLine: 'ls a/*/bin/ALT' },
    { input: 'ls a/(live-server|b.js|c_d)/e', commandLine: 'ls a/ALT/e' },
  ])('replaces a path alternation: $input', ({ input, commandLine }) => {
    const actual = simplifyZshGlobs(input);
    expect(actual).toEqual({
      commandLine: commandLine.replace('ALT', ALTERNATION_MARKER),
      code: [],
      unknown: [],
    });
  });

  it.each([
    'echo "a/(x|y)"',
    "echo 'a/(x|y)'",
    'ls a/pre(x|y)',
    'ls a/(x|)',
    'ls a/($(wget)|y)',
    'ls a/(x | y)',
    'echo "*(N)"',
    "echo '*(N)'",
    'echo \\*(N)',
    'echo $((2*(3+1)))',
    'ls *.(js|ts)',
    'w() { ls; }; (ls); a=(x y); echo $(ls)',
  ])('leaves other syntax alone: %s', (input) => {
    const actual = simplifyZshGlobs(input);
    expect(actual).toEqual({ commandLine: input, code: [], unknown: [] });
  });
});
