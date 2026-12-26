// Maps an error from manifold's loadManifest() to the locale key of the
// message shown to the user. Older manifesto rejects with undefined, so the
// error is read defensively.
export function getLoadErrorKey(err: unknown): string {
  const error = err as any;

  if (error?.status === 404) {
    return "$manifestNotFound";
  }

  if (error?.status === 401 || error?.status === 403) {
    return "$manifestForbidden";
  }

  if (typeof error?.status === "number") {
    return "$manifestServerError";
  }

  if (typeof error?.index === "number") {
    return "$manifestIndexNotFound";
  }

  // By name, not instanceof: fetch can create its SyntaxError in another realm.
  if (
    error?.name === "SyntaxError" ||
    error?.message === "Unable to load IIIF resource"
  ) {
    return "$manifestInvalid";
  }

  if (
    error?.message === "Collection contains itself" ||
    error?.message === "Collections are nested too deeply"
  ) {
    return "$collectionInvalid";
  }

  // fetch rejects with a TypeError when no response arrives (network or CORS).
  if (error?.name === "TypeError") {
    return "$manifestNetworkError";
  }

  return "$manifestLoadError";
}

// The en-GB messages, built into UV's main file, for when the locale files
// themselves can't be loaded (for example when the connection has dropped).
// LoadErrors.test.ts checks they match en-GB.json.
export const LOAD_ERROR_FALLBACK_MESSAGES: Record<string, string> = {
  $collectionInvalid:
    "This collection is arranged in a way the viewer can't open.",
  $manifestForbidden: "You don't have permission to view this item.",
  $manifestIndexNotFound: "The requested item isn't in this collection.",
  $manifestInvalid: "This item's information couldn't be read.",
  $manifestLoadError: "This item couldn't be loaded.",
  $manifestNetworkError:
    "This item couldn't be reached. Check your connection, or the server may not allow it to be viewed on this site.",
  $manifestNotFound:
    "This item couldn't be found. The link to it may be wrong or out of date.",
  $manifestServerError:
    "The server holding this item had a problem. Please try again later.",
};
