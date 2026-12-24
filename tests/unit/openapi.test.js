const app = require('../../src/app');
const openapi = require('../../src/docs/openapi');

// Lists "GET /api/reports/{id}" for every route registered in Express.
function routesOf(router, prefix = '') {
  return router.stack.flatMap((layer) => {
    if (layer.route) {
      const url = (prefix + layer.route.path).replace(/\/$/, '').replace(/:(\w+)/g, '{$1}');
      return Object.keys(layer.route.methods).map((method) => `${method.toUpperCase()} ${url}`);
    }
    if (layer.name !== 'router') return [];
    const mount = layer.regexp.source.replace('^\\/', '/').replace('\\/?(?=\\/|$)', '').replace(/\\\//g, '/').replace(/\\-/g, '-');
    return routesOf(layer.handle, prefix + mount);
  });
}

test('the documentation lists exactly the endpoints that exist', () => {
  const documented = Object.entries(openapi.paths).flatMap(([url, operations]) => Object.keys(operations)
    .filter((key) => key !== 'parameters').map((method) => `${method.toUpperCase()} ${url}`));
  const actual = routesOf(app._router).filter((route) => !route.includes('/api-docs'));
  expect(actual.length).toBeGreaterThan(30);
  expect(documented.sort()).toEqual(actual.sort());
});

test('every schema reference exists', () => {
  const refs = [...JSON.stringify(openapi).matchAll(/#\/components\/schemas\/(\w+)/g)].map((m) => m[1]);
  refs.forEach((name) => expect(openapi.components.schemas).toHaveProperty(name));
});
