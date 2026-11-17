#!/usr/bin/env node
// Committed shim so npm can link the bin before the first build. The real CLI is dist/cli.js.
import '../dist/cli.js';
