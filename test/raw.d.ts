// The text of a file, as Vite imports it with ?raw, such as the manifest of the app.
declare module "*?raw" {
  const text: string;
  export default text;
}

/** The modules that a pattern names, by their paths from the file, as Vite lists them. */
interface ImportMeta {
  glob(pattern: string | string[]): Record<string, () => Promise<unknown>>;
  /** The text of each file that a pattern names. */
  glob(
    pattern: string,
    options: { eager: true; query: "?raw"; import: "default" },
  ): Record<string, string>;
}
