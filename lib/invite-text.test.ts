import { describe, expect, it } from 'vitest';
import { justThePassword } from './invite-text';

describe('justThePassword', () => {
  it('finds the password in a pasted message', () => {
    expect(
      justThePassword("Here's the link: https://call.wireddiff.ca/josh-x-a-t555 Password: K7P-4XM"),
    ).toBe('K7P-4XM');
    expect(justThePassword('Password: K7P-4XM')).toBe('K7P-4XM');
    expect(justThePassword('password k7p4xm')).toBe('k7p4xm');
  });
  it('leaves normal typing alone', () => {
    for (const t of ['', 'K7', 'K7P-4XM', 'k7p 4xm', 'pass']) expect(justThePassword(t)).toBe(t);
  });
});
