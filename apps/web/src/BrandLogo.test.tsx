import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { BrandLogo } from './BrandLogo';

it.each([true, false])('exposes a single named logo, compact=%s', compact => {
  const logo = renderToStaticMarkup(<BrandLogo compact={compact} />);
  expect(logo).toMatch(/<span [^>]*role="img"[^>]*aria-label="Jupiter"/);
  expect(logo).toMatch(/<img [^>]*alt=""/);
});
