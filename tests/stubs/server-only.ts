// Empty stub for the `server-only` marker package under vitest.
// The Next.js runtime resolves `server-only` from its bundled compiled
// modules; vitest doesn't, so this alias prevents an unresolvable import
// when test files transitively pull in `.server.ts` modules.
export {}
