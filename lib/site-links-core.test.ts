import { describe, expect, it } from 'vitest';
import { mainPages, typedSite } from './site-links-core';

const home = new URL('https://www.bellahair.ca/');
const html = `<header><a href="/"><img></a><nav><a href="/services">Services &amp; prices</a><a href="https://bellahair.ca/about-us/">About</a>
<a href="/cart">Cart</a><a href="https://facebook.com/bella">FB</a><a href="mailto:a@b.ca">Mail</a><a href="#top">Top</a></nav></header>
<main><a href="/book-now?x=1"><span>Book a really long call to action label right here</span></a><a href="/services/">Again</a><a href="/menu.pdf">Menu</a><a href="http://192.168.0.1/x">Router</a></main>`;

describe('mainPages', () => {
  it('takes their own menu pages and skips the junk', () => {
    expect(mainPages(html, home).map((p) => [p.title, p.url])).toEqual([
      ['Home', 'https://www.bellahair.ca/'],
      ['Services & prices', 'https://www.bellahair.ca/services'],
      ['About', 'https://bellahair.ca/about-us/'],
      ['Book now', 'https://www.bellahair.ca/book-now?x=1'],
    ]);
  });
  it('stops at the limit', () => {
    const many = Array.from({ length: 40 }, (_, i) => `<a href="/p${i}">P${i}</a>`).join('');
    expect(mainPages(many, home, 6)).toHaveLength(6);
  });
});

describe('typedSite', () => {
  it('fixes up what Josh types and refuses anything private', () => {
    expect(typedSite('bellahair.ca/services')).toBe('https://bellahair.ca/services');
    expect(typedSite('http://bellahair.ca')).toBe('https://bellahair.ca/');
    for (const bad of [
      '',
      'hello there',
      'localhost',
      '10.0.0.1',
      'javascript:alert(1)',
      'file:///etc',
    ])
      expect(typedSite(bad)).toBeNull();
  });
});
