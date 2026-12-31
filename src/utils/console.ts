export const consoleLevels = ['log', 'warn', 'debug', 'info', 'error'] as const;
export type ConsoleLevel = (typeof consoleLevels)[number];

/**
 * Not every value can be converted to a string, e.g. objects without a prototype (like module namespaces and the
 * `groups` of a regex match) throw a TypeError. Logging them must not throw, since it doesn't with the native console.
 */
function stringifyArg(arg: unknown): string {
  if (arg == null) return '';
  try {
    return String(arg);
  } catch {
    return Object.prototype.toString.call(arg);
  }
}

export function wrapConsoleMethod(
  console: any,
  level: ConsoleLevel,
  callback: (level: ConsoleLevel, msg: string) => void,
) {
  const _consoleMethod = console[level];
  const _console = console;

  if (!_consoleMethod) {
    return;
  }

  console[level] = function () {
    const args: unknown[] = [].slice.call(arguments);
    const message = args.map(stringifyArg).join(' ');
    callback(level, message);
    _consoleMethod.apply(_console, args);
  };
}
