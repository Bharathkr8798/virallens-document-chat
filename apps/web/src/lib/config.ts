/** Public base URL of the Express API. Only non-secret value exposed to the browser. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");
