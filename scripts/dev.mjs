import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const options = process.argv.slice(2)
  .filter((option) => option !== "--strictPort")
  .map((option) => option === "--host" ? "--hostname" : option);

process.argv = [process.execPath, next, "dev", ...options];
await import(pathToFileURL(next).href);
