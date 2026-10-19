import type { Sheet } from "@/lib/import/spreadsheet";
import type { ParseResponse } from "./parse.worker";

/** Parses a spreadsheet in a Web Worker. The file never leaves the browser. */
export async function parseFile(file: File): Promise<Sheet[]> {
  const data = await file.arrayBuffer();
  const worker = new Worker(new URL("./parse.worker.ts", import.meta.url), { type: "module" });
  try {
    const response = await new Promise<ParseResponse>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<ParseResponse>) => resolve(event.data);
      worker.onerror = () => reject(new Error("That file couldn’t be read. Save it as .xlsx or .csv and try again."));
      worker.postMessage({ data, fileName: file.name }, [data]);
    });
    if ("error" in response) throw new Error(response.error);
    return response.sheets;
  } finally {
    worker.terminate();
  }
}
