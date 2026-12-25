import { simplifyZshGlobs } from '../simplifyZshGlobs.js';

describe('simplifyZshGlobs', () => {
  it.each([
    { input: 'ls *.jsonl(N.m-10)', commandLine: 'ls *.jsonl' },
    { input: 'ls **/*(.om[1])', commandLine: 'ls **/*' },
    { input: 'ls a?(/) [ab](N:t) *(#qN)', commandLine: 'ls a? [ab] *' },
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

  it('reports unknown qualifiers and keeps them', () => {
    const actual = simplifyZshGlobs('ls *(zzz)');
    expect(actual).toEqual({
      commandLine: 'ls *(zzz)',
      code: [],
      unknown: ['*(zzz)'],
    });
  });

  it.each([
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
