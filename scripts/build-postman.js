// Builds postman/UMYFind.postman_collection.json from the OpenAPI description,
// so both always list the same endpoints. Run "npm run postman" after changing openapi.js.
const fs = require('fs');
const path = require('path');
const openapi = require('../src/docs/openapi');

const example = (schema) => {
  if (schema.example !== undefined) return schema.example;
  if (schema.type === 'array') return [example(schema.items)];
  if (schema.type === 'object') return Object.fromEntries(Object.entries(schema.properties).map(([k, v]) => [k, example(v)]));
  return '';
};

// Saves the tokens after login and refresh, so the other requests work right away.
const SAVE_TOKENS = [
  'const { data } = pm.response.json();',
  "if (data && data.accessToken) {",
  "  pm.collectionVariables.set('accessToken', data.accessToken);",
  "  pm.collectionVariables.set('refreshToken', data.refreshToken);",
  '}',
];

function toBody(content) {
  const form = content['multipart/form-data'];
  if (!form) {
    const body = example(content['application/json'].schema);
    if (body.refreshToken) body.refreshToken = '{{refreshToken}}';
    return { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
  }
  const fields = Object.entries(form.schema.properties).map(([key, schema]) => (schema.format === 'binary'
    ? { key, type: 'file', src: [] }
    : { key, type: 'text', value: String(example(schema)) }));
  return { mode: 'formdata', formdata: fields };
}

function toRequest(url, method, operation) {
  const segments = url.slice(1).split('/').map((part) => part.replace(/^{(.+)}$/, ':$1'));
  const params = (operation.parameters || []).filter((p) => p.in === 'query');
  const variables = segments.filter((s) => s.startsWith(':')).map((s) => ({ key: s.slice(1), value: '1' }));
  const item = {
    name: operation.summary,
    request: {
      method: method.toUpperCase(),
      header: [],
      url: {
        raw: `{{baseUrl}}/${segments.join('/')}`,
        host: ['{{baseUrl}}'],
        path: segments,
        query: params.map((p) => ({ key: p.name, value: '', description: p.description, disabled: true })),
        variable: variables,
      },
    },
  };
  if (operation.security) item.request.auth = { type: 'noauth' };
  if (operation.requestBody) item.request.body = toBody(operation.requestBody.content);
  if (/login|refresh|password/.test(url)) item.event = [{ listen: 'test', script: { type: 'text/javascript', exec: SAVE_TOKENS } }];
  return item;
}

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const folders = openapi.tags.map(({ name }) => ({
  name,
  item: Object.entries(openapi.paths).flatMap(([url, operations]) => METHODS
    .filter((method) => operations[method] && operations[method].tags[0] === name)
    .map((method) => toRequest(url, method, operations[method]))),
}));

const collection = {
  info: { name: 'UMYFind API', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{accessToken}}', type: 'string' }] },
  variable: [
    { key: 'baseUrl', value: 'http://localhost:4000' }, { key: 'accessToken', value: '' }, { key: 'refreshToken', value: '' },
  ],
  item: folders,
};

const target = path.join(__dirname, '..', 'postman', 'UMYFind.postman_collection.json');
fs.writeFileSync(target, `${JSON.stringify(collection, null, 2)}\n`);
console.log(`Wrote ${folders.reduce((n, f) => n + f.item.length, 0)} requests to ${path.relative(process.cwd(), target)}`);
