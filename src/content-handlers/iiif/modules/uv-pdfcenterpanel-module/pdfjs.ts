let pdfjs: Promise<any> | undefined;

/** Loads pdf.js and sets up its worker, once per page. */
export function loadPdfjs(): Promise<any> {
  if (!pdfjs) {
    pdfjs = setUpPdfjs().catch((error) => {
      // Let the next PDF try again.
      pdfjs = undefined;
      throw error;
    });
  }
  return pdfjs;
}

async function setUpPdfjs(): Promise<any> {
  const lib = await import(
    /* webpackChunkName: "pdfjs" */ /* webpackMode: "lazy" */ "pdfjs-dist"
  );

  if (await canStartBlobWorker()) {
    const { default: worker } = await import(
      /* webpackChunkName: "pdfjs-worker" */ "./js/pdf-worker"
    );
    lib.GlobalWorkerOptions.workerSrc = createScriptUrl(worker.content);
  } else {
    // This sets globalThis.pdfjsWorker, which pdf.js runs on the main thread.
    await import(
      /* webpackChunkName: "pdfjs-main-thread" */
      // @ts-ignore: pdfjs-dist has no types for its worker.
      "pdfjs-dist/build/pdf.worker.min.mjs"
    );
  }

  return lib;
}

function createScriptUrl(source: string): string {
  return URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
}

/** A site's Content-Security-Policy can block workers made from blob: URLs. */
function canStartBlobWorker(): Promise<boolean> {
  return new Promise((resolve) => {
    const url = createScriptUrl("postMessage(null)");
    const finish = (started: boolean) => {
      URL.revokeObjectURL(url);
      resolve(started);
    };
    try {
      const worker = new Worker(url);
      worker.onmessage = () => {
        worker.terminate();
        finish(true);
      };
      worker.onerror = () => finish(false);
    } catch {
      finish(false);
    }
  });
}

/**
 * Gives pdf.js its image decoders, for getDocument's BinaryDataFactory option.
 * pdf.js asks for one only when a PDF needs it.
 */
export class PdfjsDecoderFactory {
  async fetch({ filename }: { filename: string }): Promise<Uint8Array> {
    const { default: decoder } = await this._load(filename);
    return Uint8Array.from(atob(decoder.content), (char) => char.charCodeAt(0));
  }

  private _load(filename: string): Promise<{ default: { content: string } }> {
    switch (filename) {
      case "openjpeg.wasm":
        return import(
          /* webpackChunkName: "pdfjs-openjpeg" */ "./js/openjpeg-wasm"
        );
      case "jbig2.wasm":
        return import(/* webpackChunkName: "pdfjs-jbig2" */ "./js/jbig2-wasm");
      default:
        throw new Error(`UV doesn't include pdf.js's ${filename}`);
    }
  }
}
