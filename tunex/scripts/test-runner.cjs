/* eslint-disable @typescript-eslint/no-require-imports */
const { resolve } = require("path");

// Pre-fill server-only in require cache so Node never throws
const serverOnlyPath = resolve(__dirname, "../node_modules/server-only/index.js");
require.cache[serverOnlyPath] = {
  id: serverOnlyPath,
  filename: serverOnlyPath,
  loaded: true,
  exports: {},
};

require("./load-env.ts");
require("./test-time-capsule.ts");
