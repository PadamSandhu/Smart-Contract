# Smart-Contract

Generates a lease and checks its various clauses to ensure compliance with relevant legislation. If any clause exceeds maximums, or falls short of minimums, prescribed by law for the applicable jurisdiction (`ON`, or as specified by `DEFAULT_JURISDICTION`), no HTML will be generated.

![Statutory lease validation engine and SHA-256 audit hash-chain architecture](docs/architecture.svg)

## Tamper-evident hash chain & usage

Agreements passing all checks have their SHA-256 hash calculated, and appended to the hash of the previous agreement. On retrieval, the hash of the retrieved agreement, and all preceding agreements, is calculated and compared. Any modification of the underlying JSON would therefore be detected.

Build client-side files, run tests, and launch server listening on port 8080 (`PORT` and `CORS_ORIGIN` can also be overridden in `.env`):

```bash
npm install
npm test
npm run build
npm start
```
