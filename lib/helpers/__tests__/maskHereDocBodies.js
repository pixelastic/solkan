import { maskHereDocBodies } from '../maskHereDocBodies.js';

describe('maskHereDocBodies', () => {
  it.each([
    { title: 'quoted delimiter', input: "cat <<'EOF'\nsay \"hi\nEOF\nls" },
    { title: 'unquoted delimiter', input: 'cat <<EOF\nsay "hi\nEOF\nls' },
    { title: 'indented', input: 'cat <<-EOF | grep a\n\tsay "hi\n\tEOF' },
    { title: 'two bodies', input: 'a <<A <<B\nsay "hi\nA\nsay "hi\nB' },
    {
      title: 'inside a substitution',
      input: 'echo "$(cat <<\'EOF\'\nsay "hi\nEOF\n)"',
    },
  ])('hides and restores the body: $title', ({ input }) => {
    const { commandLine, restore } = maskHereDocBodies(input);
    expect(commandLine).not.toContain('say');
    expect(restore(commandLine)).toEqual(input);
  });

  it.each(['ls', 'echo "<<EOF"', 'cat <<< "say hi"', 'echo $((1 << 2))'])(
    'leaves other syntax alone: %s',
    (input) => {
      const { commandLine } = maskHereDocBodies(input);
      expect(commandLine).toEqual(input);
    },
  );
});
