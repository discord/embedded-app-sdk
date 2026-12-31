import {wrapConsoleMethod} from '../console';

describe('wrapConsoleMethod', () => {
  function wrap() {
    const native = jest.fn();
    const callback = jest.fn();
    const target = {log: native};
    wrapConsoleMethod(target, 'log', callback);
    return {target, native, callback};
  }

  it('forwards the message and calls the original method', () => {
    const {target, native, callback} = wrap();
    const args = ['a', 1, null, undefined, {}, [1, [2, 3]], new Error('oops')];
    (target.log as any)(...args);

    expect(callback).toHaveBeenCalledWith('log', 'a 1   [object Object] 1,2,3 Error: oops');
    expect(native).toHaveBeenCalledWith(...args);
  });

  it.each([
    ['a symbol', Symbol('foo'), 'Symbol(foo)'],
    ['an object without a prototype', Object.create(null), '[object Object]'],
    ['the groups of a regex match', 'foo'.match(new RegExp('(?<name>foo)'))?.groups, '[object Object]'],
    ['an array containing a symbol', [Symbol('foo')], '[object Array]'],
  ])('does not throw when logging %s', (_, value, expected) => {
    const {target, native, callback} = wrap();
    expect(() => (target.log as any)('value:', value)).not.toThrow();

    expect(callback).toHaveBeenCalledWith('log', `value: ${expected}`);
    expect(native).toHaveBeenCalledWith('value:', value);
  });
});
