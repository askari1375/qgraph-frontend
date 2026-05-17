# Feature Docs

This folder documents product areas and their frontend integration points.
Use it when you need to understand a route, service client, backend dependency,
or feature-specific testing pattern.

## Contents

- [auth.md](./auth.md)
- [quran.md](./quran.md)
- [search.md](./search.md)
- [segmentation.md](./segmentation.md)
- [references.md](./references.md)

## Conventions

Feature code usually follows this shape:

```text
src/app/<route>/...
src/features/<feature>/...
src/services/<backend-app>/...
```

Routes own page-level composition and metadata. Feature folders own UI,
client hooks, query keys, and local helper functions. Service folders own typed
HTTP calls to Django.

When adding a feature doc, include:

- route surface
- main files
- backend endpoints
- client/server data flow
- important edge cases
- test locations
