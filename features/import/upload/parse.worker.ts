import { readSpreadsheet } from "@/lib/import/spreadsheet";

export type ParseRequest = { data: ArrayBuffer; fileName: string };
export type ParseResponse = { sheets: ReturnType<typeof readSpreadsheet> } | { error: string };

self.onmessage = (event: MessageEvent<ParseRequest>) => {
  const { data, fileName } = event.data;
  let response: ParseResponse;
  try {
    const sheets = readSpreadsheet(data, fileName);
    response = sheets.length ? { sheets } : { error: "That file looks empty." };
  } catch {
    response = { error: "That file couldn’t be read. Save it as .xlsx or .csv and try again." };
  }
  self.postMessage(response);
};
