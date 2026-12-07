// `react-dom/server.browser` has the same API as `react-dom/server`, but
// @types/react-dom doesn't ship a declaration for that entry point.
declare module 'react-dom/server.browser' {
  export * from 'react-dom/server';
}
