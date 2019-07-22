# Smart-Contract

Generates most of the text of a lease, given suitable inputs, and verifies various provisions are within permitted ranges (e.g. maximum security deposit, minimum period of notice) under, for example, Ontario law. The complete text is then hashed, and further hashes formed, to provide an immutable record. Any unacceptable provisions will prevent generation of the corresponding HTML. All reads of stored data will hash and verify the underlying data and the sequence of hashes.

## Quick Start

```bash
npm install
npm test
npm run build
npm start
```

## Scripts

| Script | Command |
| --- | --- |
| `npm start` | `node backend/server.js` |
| `npm run build` | `node frontend/scripts/build.js` |
| `npm test` | `mocha --require @babel/register --timeout 10000 "test/**/*.test.js"` |

## Environment

```ini
PORT=8080
CORS_ORIGIN=http://localhost:3000
DEFAULT_JURISDICTION=ON
```

## License

MIT
