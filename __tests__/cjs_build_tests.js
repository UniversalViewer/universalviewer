const fs = require("fs");
const path = require("path");

const cjsDir = path.resolve(__dirname, "..", "dist", "cjs");

// A relative require, allowing for comments before the path, such as the
// webpack magic comments tsc keeps in a dynamic import.
const RELATIVE_REQUIRE =
  /require\(\s*(?:\/\*[\s\S]*?\*\/\s*)*"(\.\.?\/[^"]+)"/g;

// dist/cjs (the package's "main" entry) is tsc's output plus the files
// copy-files adds, so a module can require a file neither of them wrote.
// Run `npm run build-tsc` first so dist/cjs is current.
describe("CommonJS build", () => {
  it("has a file for every relative require", () => {
    const modules = fs
      .readdirSync(cjsDir, { recursive: true })
      .filter((file) => file.endsWith(".js"));
    expect(modules).toContain("index.js");

    const missing = [];
    for (const module of modules) {
      const file = path.join(cjsDir, module);
      const source = fs.readFileSync(file, "utf8");
      for (const [, request] of source.matchAll(RELATIVE_REQUIRE)) {
        try {
          require.resolve(path.resolve(path.dirname(file), request));
        } catch {
          missing.push(`${module}: ${request}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });
});
