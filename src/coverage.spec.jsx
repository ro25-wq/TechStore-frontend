/* global require:readonly */
// Register Istanbul counters for modules even when no test imports them.
// The browser entry point starts React immediately, so register its zero counts
// without mounting a second application in Karma's page.
const modules = require.context('./', true, /^\.\/(?!main\.jsx$|test\/)(?!.*\.spec\.)[^]+\.jsx?$/)
modules.keys().forEach(key => modules(key))

const bootstrap = require('./main.jsx?coverage-baseline')
globalThis.__coverage__[bootstrap.path] = bootstrap