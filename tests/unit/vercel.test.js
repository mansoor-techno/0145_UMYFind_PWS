const { rewrites } = require('../../vercel.json');

// Vercel uses the first rule that matches the whole path.
const target = (url) => rewrites.find(({ source }) => new RegExp(`^${source}$`).test(url)).destination;

test.each(['/api/health', '/api/reports/5/claims', '/api-docs', '/api-docs/', '/api-docs/swagger-ui.css', '/api-docs.json',
  '/uploads/photo.png', '/gateway/health'])('Vercel sends %s to the API', (url) => {
  expect(target(url)).toBe('/api/index');
});

test.each(['/', '/reports/5', '/admin/users'])('Vercel sends %s to the website', (url) => {
  expect(target(url)).toBe('/index.html');
});
