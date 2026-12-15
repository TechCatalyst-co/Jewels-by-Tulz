import {describe, expect, it} from 'vitest';
import {isIndexableHost, siteOrigin, withSiteName} from './seo';
import {rebaseSitemap} from './sitemap';

const req = (url: string) => new Request(url);

describe('siteOrigin', () => {
  it('prefers PUBLIC_SITE_URL without a trailing slash', () => {
    expect(siteOrigin(req('https://x--site.netlify.app/a'), {PUBLIC_SITE_URL: 'https://shop.example/'})).toBe(
      'https://shop.example',
    );
  });
  it('falls back to the request origin, upgraded to https', () => {
    expect(siteOrigin(req('http://shop.example/a'))).toBe('https://shop.example');
    expect(siteOrigin(req('http://localhost:3000/a'))).toBe('http://localhost:3000');
  });
});

describe('isIndexableHost', () => {
  it('never indexes Netlify deploy previews or branch deploys', () => {
    expect(isIndexableHost(req('https://deploy-preview-4--site.netlify.app/'))).toBe(false);
    expect(isIndexableHost(req('https://development--site.netlify.app/'))).toBe(false);
  });
  it('only indexes the configured production host', () => {
    const env = {PUBLIC_SITE_URL: 'https://shop.example'};
    expect(isIndexableHost(req('https://shop.example/'), env)).toBe(true);
    expect(isIndexableHost(req('https://site.netlify.app/'), env)).toBe(false);
  });
});

describe('withSiteName', () => {
  it('adds the brand to short titles only', () => {
    expect(withSiteName('Contact Us')).toBe('Contact Us | Jewels by Tulz');
    const long = '14k Yellow Gold Solid Diamond Cut Rope Chain (3.00 mm)';
    expect(withSiteName(long)).toBe(long);
  });
});

describe('rebaseSitemap', () => {
  it('drops excluded URLs and rewrites the origin', async () => {
    const xml = `<urlset><url><loc>http://localhost:3000/collections/frontpage</loc></url>
<url><loc>http://localhost:3000/collections/rings</loc></url></urlset>`;
    const res = await rebaseSitemap(
      new Response(xml),
      req('http://localhost:3000/sitemap/collections/1.xml'),
      'https://shop.example',
      (path) => path === '/collections/frontpage',
    );
    const out = await res.text();
    expect(out).not.toContain('frontpage');
    expect(out).toContain('<loc>https://shop.example/collections/rings</loc>');
  });
});
