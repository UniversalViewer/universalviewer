const path = require("path");
const { buildSync } = require("esbuild");

const repoRoot = path.resolve(__dirname, "..");

// Bundles the esbuild example's entry against dist/esm (the package's
// "module" entry), the way an implementation's esbuild build does. Run
// `npm run build-es` first so dist/esm is current.
describe("ESM build", () => {
  it("bundles the esbuild example without errors or warnings", () => {
    // Throws, listing each error, if the bundle fails.
    const { warnings } = buildSync({
      absWorkingDir: path.join(repoRoot, "npm-examples", "esbuild"),
      entryPoints: ["src/index.ts"],
      outdir: "dist",
      bundle: true,
      write: false,
      logLevel: "silent",
      alias: { universalviewer: repoRoot },
    });

    expect(warnings).toEqual([]);
  });

  // A browser can't resolve a package name, so an import left external stops
  // dist/esm loading without a bundler.
  it("imports no packages", () => {
    const { metafile } = buildSync({
      absWorkingDir: repoRoot,
      entryPoints: ["dist/esm/index.js"],
      outdir: "unused",
      bundle: true,
      splitting: true,
      format: "esm",
      packages: "external",
      metafile: true,
      write: false,
      logLevel: "silent",
    });
    const packages = Object.values(metafile.inputs)
      .flatMap(({ imports }) => imports)
      .filter(({ external }) => external)
      .map(({ path }) => path)
      // Images inlined in the stylesheets, and esbuild's own helper code.
      .filter((path) => !path.startsWith("data:") && path !== "<runtime>");

    expect([...new Set(packages)]).toEqual([]);
  });
});
