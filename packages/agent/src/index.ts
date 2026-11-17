import { readFileSync } from 'node:fs';

/** Version from this package's package.json (works from src/ and dist/). */
export function agentVersion(): string {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    version: string;
  };
  return pkg.version;
}

export const HELP_TEXT = `codevaidya-agent: Code Vaidya agent for client servers

Usage:
  codevaidya-agent [options]

Options:
  -v, --version  Print the agent version
  -h, --help     Print this help

The agent is read-only. From P4 it streams PM2 errors and answers
only three commands from Code Vaidya: tail, search and stop.
`;

export interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

/** Pure CLI logic so it can be tested without spawning a process. */
export function runCli(args: readonly string[]): CliResult {
  const [first] = args;
  if (first === '--version' || first === '-v') {
    return { code: 0, stdout: `${agentVersion()}\n`, stderr: '' };
  }
  if (first === undefined || first === '--help' || first === '-h') {
    return { code: 0, stdout: HELP_TEXT, stderr: '' };
  }
  return { code: 1, stdout: '', stderr: `Unknown option: ${first}\n\n${HELP_TEXT}` };
}
