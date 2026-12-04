// SPDX-License-Identifier: Apache-2.0

import { defineConfig } from "tsup";

export default defineConfig({
    entry: ["bin/run.ts"],
    splitting: false,
    sourcemap: false,
    clean: true,
});
