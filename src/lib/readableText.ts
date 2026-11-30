/** Test helper: turns NBSP into a plain space and drops word joiners (U+2060) so expectations stay readable. */
export const readable = (text: string) => text.replace(/\u00A0/g, " ").replace(/\u2060/g, "");
