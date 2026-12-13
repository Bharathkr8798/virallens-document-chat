export interface SSEMessage {
  event: string;
  data: string;
  id?: string;
}

/** Incremental Server-Sent Events parser (handles chunk boundaries, CRLF, multi-line data). */
export function createSSEParser(onMessage: (msg: SSEMessage) => void) {
  let buffer = "";
  let event = "";
  let dataLines: string[] = [];
  let id: string | undefined;

  const dispatch = () => {
    if (dataLines.length > 0 || event) {
      onMessage({ event: event || "message", data: dataLines.join("\n"), id });
    }
    event = "";
    dataLines = [];
    id = undefined;
  };

  const processLine = (line: string) => {
    if (line === "") return dispatch();
    if (line.startsWith(":")) return; // comment / keep-alive
    const idx = line.indexOf(":");
    const field = idx === -1 ? line : line.slice(0, idx);
    let value = idx === -1 ? "" : line.slice(idx + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "event") event = value;
    else if (field === "data") dataLines.push(value);
    else if (field === "id") id = value;
  };

  return {
    feed(chunk: string) {
      buffer += chunk;
      let nl: number;
      // Split on \n, \r\n or lone \r
      while ((nl = buffer.search(/\r\n|\n|\r/)) !== -1) {
        const sepLen = buffer.startsWith("\r\n", nl) ? 2 : 1;
        const line = buffer.slice(0, nl);
        // A trailing lone "\r" might be half of "\r\n" — wait for more data.
        if (buffer[nl] === "\r" && nl + 1 === buffer.length) break;
        buffer = buffer.slice(nl + sepLen);
        processLine(line);
      }
    },
    flush() {
      if (buffer) processLine(buffer.replace(/\r$/, ""));
      buffer = "";
      dispatch();
    },
  };
}
