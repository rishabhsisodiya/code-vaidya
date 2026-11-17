import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HELP_TEXT, runCli } from './index.js';

const { version } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string };

describe('codevaidya-agent CLI', () => {
  it.each(['--version', '-v'])('%s prints the package version', (flag) => {
    expect(runCli([flag])).toEqual({ code: 0, stdout: `${version}\n`, stderr: '' });
  });

  it.each([['--help'], ['-h'], []])('%s prints help', (...args) => {
    expect(runCli(args)).toEqual({ code: 0, stdout: HELP_TEXT, stderr: '' });
  });

  it('rejects anything else with exit code 1', () => {
    const result = runCli(['tail']);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain('Unknown option: tail');
  });
});
