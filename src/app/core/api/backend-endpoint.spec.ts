import { describe, expect, it } from 'vitest';
import { parseBackendOrigin } from './backend-endpoint';

describe('Admin backend runtime origin', () => {
  it('accepts a configured HTTPS origin independent of the build location', () => {
    expect(parseBackendOrigin({ apiBaseUrl: 'https://api.example.test:8443' }))
      .toBe('https://api.example.test:8443');
  });

  it('rejects cleartext, credentials, path, query and extra configuration', () => {
    for (const apiBaseUrl of [
      'http://api.example.test',
      'https://user:password@api.example.test',
      'https://api.example.test/api',
      'https://api.example.test?token=x',
      'https://api.example.test#fragment',
      ' https://api.example.test',
    ]) {
      expect(parseBackendOrigin({ apiBaseUrl })).toBeNull();
    }
    expect(parseBackendOrigin({ apiBaseUrl: 'https://api.example.test', secret: 'x' }))
      .toBeNull();
    expect(parseBackendOrigin(null)).toBeNull();
  });
});
