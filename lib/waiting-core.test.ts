import { describe, it, expect } from 'vitest';
import { framingAllowed, participantIdentity, safeSite } from './waiting-core';

describe('safeSite', () => {
  it('takes public https sites', () => {
    expect(safeSite('https://bellahair.ca/about')?.origin).toBe('https://bellahair.ca');
  });
  it('refuses anything else', () => {
    for (const bad of ['http://bellahair.ca', 'https://127.0.0.1', 'https://localhost', 'https://printer.local', 'https://bellahair.ca:8443', 'https://a:b@bellahair.ca', 'https://[::1]', 'javascript:alert(1)', 42, null]) {
      expect(safeSite(bad)).toBeNull();
    }
  });
});

describe('framingAllowed', () => {
  it('allows a site with no framing rules', () => expect(framingAllowed(null, null)).toBe(true));
  it('refuses X-Frame-Options', () => {
    expect(framingAllowed('SAMEORIGIN', null)).toBe(false);
    expect(framingAllowed('DENY', null)).toBe(false);
  });
  it('reads frame-ancestors', () => {
    expect(framingAllowed(null, "default-src 'self'; frame-ancestors 'self'")).toBe(false);
    expect(framingAllowed(null, "frame-ancestors 'none'")).toBe(false);
    expect(framingAllowed(null, 'frame-ancestors *')).toBe(true);
    expect(framingAllowed(null, "frame-ancestors 'self' https://call.wireddiff.ca")).toBe(true);
    expect(framingAllowed(null, "script-src 'self'")).toBe(true);
  });
});

describe('participantIdentity', () => {
  it('gives Josh the host identity only when the server says he is the host', () => {
    expect(participantIdentity('Josh', 'ab12', true)).toBe('wd-host__ab12');
    expect(participantIdentity('Josh', 'ab12', false)).toBe('Josh__ab12');
  });
  it('never lets a guest look like the host', () => {
    expect(participantIdentity('wd-host', 'ab12', false)).toBe('guest-wd-host__ab12');
    expect(participantIdentity('WD-HOST__x', 'ab12', false).startsWith('wd-host')).toBe(false);
  });
});
