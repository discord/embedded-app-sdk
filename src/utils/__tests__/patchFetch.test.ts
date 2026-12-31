/**
 * @jest-environment node
 */
import {patchUrlMappings} from '../patchUrlMappings';

// jsdom doesn't implement `fetch` or `Request`, so this uses the ones from Node with a minimal `window`
describe('patchUrlMappings fetch', () => {
  let nativeFetch: jest.Mock;
  let patchedFetch: typeof fetch;

  beforeEach(() => {
    nativeFetch = jest.fn().mockResolvedValue('response');
    const window = {fetch: nativeFetch, location: {protocol: 'https:', host: 'app.discordsays.com'}};
    (globalThis as any).window = window;
    patchUrlMappings([{prefix: '/api', target: 'example.com'}], {patchWebSocket: false, patchXhr: false});
    patchedFetch = window.fetch;
  });

  afterEach(() => {
    delete (globalThis as any).window;
  });

  function sentRequest(): Request {
    expect(nativeFetch).toHaveBeenCalledTimes(1);
    return nativeFetch.mock.calls[0][0];
  }

  it('preserves the properties of a Request', async () => {
    const request = new Request('https://example.com/foo', {
      method: 'POST',
      headers: {'x-test': 'request'},
      body: 'request body',
    });
    await expect(patchedFetch(request)).resolves.toBe('response');

    const sent = sentRequest();
    expect(sent.url).toBe('https://app.discordsays.com/api/foo');
    expect(sent.method).toBe('POST');
    expect(sent.headers.get('x-test')).toBe('request');
    expect(await sent.text()).toBe('request body');
  });

  it('gives init precedence over the Request', async () => {
    const controller = new AbortController();
    const request = new Request('https://example.com/foo', {
      method: 'POST',
      headers: {'x-test': 'request'},
      body: 'request body',
    });
    await patchedFetch(request, {
      method: 'PUT',
      headers: {'x-test': 'init'},
      body: 'init body',
      signal: controller.signal,
    });

    const sent = sentRequest();
    expect(sent.method).toBe('PUT');
    expect(sent.headers.get('x-test')).toBe('init');
    expect(await sent.text()).toBe('init body');
    controller.abort();
    expect(sent.signal.aborted).toBe(true);
  });

  it('keeps Request properties that init leaves undefined', async () => {
    await patchedFetch(new Request('https://example.com/foo', {method: 'DELETE'}), {method: undefined});
    expect(sentRequest().method).toBe('DELETE');
  });

  it('sends a Request with an empty body', async () => {
    await patchedFetch(new Request('https://example.com/foo', {method: 'POST', body: ''}));

    const sent = sentRequest();
    expect(sent.method).toBe('POST');
    expect(await sent.text()).toBe('');
  });

  it('rejects when the body of the Request was already used', async () => {
    const request = new Request('https://example.com/foo', {method: 'POST', body: 'request body'});
    await request.text();

    await expect(patchedFetch(request)).rejects.toThrow('Body has already been read');
    expect(nativeFetch).not.toHaveBeenCalled();
  });
});
