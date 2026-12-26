// The CommonJS build, because the UMD build (manifold's "main") needs browser
// globals. Like the ES module build webpack uses, it loads manifesto.js from
// node_modules rather than bundling its own copy.
import { loadManifest } from "@iiif/manifold/dist-commonjs";
import { getLoadErrorKey, LOAD_ERROR_FALLBACK_MESSAGES } from "./LoadErrors";
import enGB from "../../locales/en-GB.json";
import defaultConfig from "./extensions/uv-default-extension/config/config.json";

const MANIFEST_URL = "https://example.org/iiif/manifest.json";

// Every key getLoadErrorKey returns.
const LOAD_ERROR_KEYS = [
  "$collectionInvalid",
  "$manifestForbidden",
  "$manifestIndexNotFound",
  "$manifestInvalid",
  "$manifestLoadError",
  "$manifestNetworkError",
  "$manifestNotFound",
  "$manifestServerError",
];
const RESOLVED = Symbol("loadManifest resolved");

function collectionResponse(id: string, items: object[]): Response {
  return new Response(
    JSON.stringify({
      "@context": "http://iiif.io/api/presentation/3/context.json",
      id,
      type: "Collection",
      label: { en: ["A collection"] },
      items,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}

// A sub-collection reference, as it appears in a collection's items.
function subCollection(id: string): object {
  return { id, type: "Collection", label: { en: ["A sub-collection"] } };
}

// Gets the error manifold's loadManifest() (the call UV makes) rejects with
// when fetch behaves as given, so each test uses the real error shape.
async function loadManifestError(
  fetchStub: (url: string) => Promise<Response>,
  options: Record<string, unknown> = {}
): Promise<any> {
  const originalFetch = global.fetch;
  global.fetch = jest.fn(fetchStub) as any;

  try {
    // The defaults UV passes (IIIFContentHandler._reload).
    const result = await loadManifest({
      manifestUri: MANIFEST_URL,
      manifestIndex: 0,
      canvasIndex: 0,
      ...options,
    } as any).then(
      () => RESOLVED,
      (err) => err
    );
    expect(result).not.toBe(RESOLVED);
    return result;
  } finally {
    global.fetch = originalFetch;
  }
}

describe("getLoadErrorKey", () => {
  it("returns the generic key for undefined, which older manifesto rejects with", () => {
    expect(getLoadErrorKey(undefined)).toBe("$manifestLoadError");
  });

  it("returns the generic key for an error it doesn't recognise", () => {
    expect(getLoadErrorKey(new Error("Something else went wrong"))).toBe(
      "$manifestLoadError"
    );
  });

  it("returns the not-found key for an HTTP 404", async () => {
    const err = await loadManifestError(
      async () =>
        new Response("Not Found", { status: 404, statusText: "Not Found" })
    );

    expect(err.status).toBe(404);
    expect(err.url).toBe(MANIFEST_URL);
    expect(getLoadErrorKey(err)).toBe("$manifestNotFound");
  });

  it.each([
    [401, "Unauthorized"],
    [403, "Forbidden"],
  ])("returns the forbidden key for an HTTP %i", async (status, statusText) => {
    const err = await loadManifestError(
      async () => new Response(statusText, { status, statusText })
    );

    expect(err.status).toBe(status);
    expect(getLoadErrorKey(err)).toBe("$manifestForbidden");
  });

  it.each([
    [500, "Internal Server Error"],
    [502, "Bad Gateway"],
  ])(
    "returns the server-error key for an HTTP %i",
    async (status, statusText) => {
      const err = await loadManifestError(
        async () => new Response(statusText, { status, statusText })
      );

      expect(err.status).toBe(status);
      expect(getLoadErrorKey(err)).toBe("$manifestServerError");
    }
  );

  describe("when the requested index isn't in the collection", () => {
    it("returns the index key for a missing manifestIndex", async () => {
      const err = await loadManifestError(
        async (url) =>
          collectionResponse(url, [
            {
              id: "https://example.org/iiif/manifest-1.json",
              type: "Manifest",
              label: { en: ["Only manifest"] },
            },
          ]),
        { manifestIndex: 5 }
      );

      expect(err.message).toBe("Manifest index not found");
      expect(err.index).toBe(5);
      expect(getLoadErrorKey(err)).toBe("$manifestIndexNotFound");
    });

    it("returns the index key for a missing collectionIndex", async () => {
      const err = await loadManifestError(
        async (url) =>
          collectionResponse(url, [
            subCollection("https://example.org/iiif/collection-1.json"),
          ]),
        { collectionIndex: 5 }
      );

      expect(err.message).toBe("Collection index not found");
      expect(err.index).toBe(5);
      expect(getLoadErrorKey(err)).toBe("$manifestIndexNotFound");
    });
  });

  it("returns the invalid key when the response isn't JSON", async () => {
    const err = await loadManifestError(
      async () =>
        new Response("<html><body>Sign in</body></html>", {
          status: 200,
          headers: { "Content-Type": "text/html" },
        })
    );

    // By name: fetch's SyntaxError can come from another realm, which
    // makes instanceof unreliable.
    expect(err.name).toBe("SyntaxError");
    expect(err.url).toBe(MANIFEST_URL);
    expect(getLoadErrorKey(err)).toBe("$manifestInvalid");
  });

  it("returns the invalid key when the JSON isn't a manifest or collection", async () => {
    const err = await loadManifestError(
      async () =>
        new Response(
          JSON.stringify({ id: MANIFEST_URL, type: "AnnotationPage" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
    );

    expect(err.message).toBe("Unable to load IIIF resource");
    expect(err.url).toBe(MANIFEST_URL);
    expect(getLoadErrorKey(err)).toBe("$manifestInvalid");
  });

  it("returns the collection key when a collection contains itself", async () => {
    const err = await loadManifestError(async (url) =>
      collectionResponse(url, [subCollection(MANIFEST_URL)])
    );

    expect(err.message).toBe("Collection contains itself");
    expect(err.url).toBe(MANIFEST_URL);
    expect(getLoadErrorKey(err)).toBe("$collectionInvalid");
  });

  it("returns the collection key when collections are nested too deeply", async () => {
    // Every collection holds only one, new, sub-collection.
    const err = await loadManifestError(async (url) =>
      collectionResponse(url, [subCollection(`${url}/child`)])
    );

    expect(err.message).toBe("Collections are nested too deeply");
    expect(getLoadErrorKey(err)).toBe("$collectionInvalid");
  });

  it("returns the network key when fetch fails (network or CORS)", async () => {
    // What browsers reject fetch with when no response arrives.
    const err = await loadManifestError(async () => {
      throw new TypeError("Failed to fetch");
    });

    expect(err.name).toBe("TypeError");
    expect(err.url).toBe(MANIFEST_URL);
    expect(getLoadErrorKey(err)).toBe("$manifestNetworkError");
  });
});

// Used when UV can't load its locale files, so they must match en-GB.
describe("LOAD_ERROR_FALLBACK_MESSAGES", () => {
  it("has exactly the keys getLoadErrorKey returns", () => {
    expect(Object.keys(LOAD_ERROR_FALLBACK_MESSAGES).sort()).toEqual(
      LOAD_ERROR_KEYS
    );
  });

  it.each(LOAD_ERROR_KEYS)("matches en-GB for %s", (key) => {
    expect(LOAD_ERROR_FALLBACK_MESSAGES[key]).toBe(enGB[key]);
  });
});

// _showLoadError reads the message from here, without the "$". A missing
// entry would show an empty message.
describe("the default extension's loadErrors config", () => {
  const content = defaultConfig.modules.loadErrors.content;

  it("has exactly the keys getLoadErrorKey returns", () => {
    expect(Object.keys(content).sort()).toEqual(
      LOAD_ERROR_KEYS.map((key) => key.slice(1))
    );
  });

  it.each(LOAD_ERROR_KEYS)("maps %s to its locale marker", (key) => {
    expect(content[key.slice(1)]).toBe(key);
  });
});
