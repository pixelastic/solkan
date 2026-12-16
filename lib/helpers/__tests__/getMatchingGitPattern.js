import { getMatchingGitPattern } from '../getMatchingGitPattern.js';

describe('getMatchingGitPattern', () => {
  it.each([
    {
      commandLine: 'git -C /some/path status',
      allowList: ['git status'],
      expected: 'git status',
    },
    {
      commandLine: 'git -C /a -C /b status',
      allowList: ['git status'],
      expected: 'git status',
    },
    {
      commandLine: 'git -c core.autocrlf=false status',
      allowList: ['git status'],
      expected: 'git status',
    },
    {
      commandLine: 'git --git-dir=/path/.git status',
      allowList: ['git status'],
      expected: 'git status',
    },
    {
      commandLine: 'git --work-tree=/path status',
      allowList: ['git status'],
      expected: 'git status',
    },
    {
      commandLine: 'git -C /path -c user.email=x status',
      allowList: ['git status'],
      expected: 'git status',
    },
    {
      commandLine: 'git status',
      allowList: ['git status'],
      expected: 'git status',
    },
    {
      commandLine: 'git status --short',
      allowList: ['git status'],
      expected: 'git status',
    },
    {
      commandLine: 'git -C /path',
      allowList: ['git status'],
      expected: null,
    },
    {
      commandLine: 'git -C /path status',
      allowList: ['git log'],
      expected: null,
    },
    {
      commandLine: 'git worktree list',
      allowList: ['git worktree list'],
      expected: 'git worktree list',
    },
    {
      commandLine: 'git worktree list',
      allowList: ['git worktree'],
      expected: 'git worktree',
    },
    {
      commandLine: 'git worktree add /some/path',
      allowList: ['git worktree list'],
      expected: null,
    },
    {
      commandLine: 'git -C /path worktree list',
      allowList: ['git worktree list'],
      expected: 'git worktree list',
    },
    {
      commandLine: 'git log --oneline 2>&1',
      allowList: ['git log'],
      expected: 'git log',
    },
    {
      commandLine: 'git log 2>/dev/null',
      allowList: ['git log'],
      expected: 'git log',
    },
    {
      commandLine: "git log -S'x' 2>&1",
      allowList: ['git log'],
      expected: 'git log',
    },
    {
      commandLine: 'git log > out.txt',
      allowList: ['git log'],
      expected: 'git log',
    },
    {
      commandLine: 'git log <<< "x"',
      allowList: ['git log'],
      expected: 'git log',
    },
    {
      commandLine: 'git log <<EOF\nx\nEOF',
      allowList: ['git log'],
      expected: 'git log',
    },
    {
      commandLine: 'git log 2>&1',
      allowList: ['git status'],
      expected: null,
    },
  ])('$commandLine', ({ commandLine, allowList, expected }) => {
    expect(getMatchingGitPattern(commandLine, allowList)).toEqual(expected);
  });
});
