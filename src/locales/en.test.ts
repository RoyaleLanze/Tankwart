import { de } from "./de";
import { en } from "./en";

type Tree = { [key: string]: string | Tree };

/** "auth.fieldErrors.emailMissing" → "Enter your email address." for every leaf of the tree. */
function leaves(tree: Tree, prefix = ""): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") result.set(path, value);
    else leaves(value, path).forEach((text, nested) => result.set(nested, text));
  }
  return result;
}

const placeholders = (text: string) => [...text.matchAll(/{{(\w+)}}/g)].map((m) => m[1]).sort();

describe("English texts", () => {
  const german = leaves(de);
  const english = leaves(en);

  it("have exactly the keys of the German texts", () => {
    expect([...english.keys()].sort()).toEqual([...german.keys()].sort());
  });

  it("are not empty", () => {
    const empty = [...english].filter(([, text]) => text.trim() === "").map(([key]) => key);
    expect(empty).toEqual([]);
  });

  it("use the same placeholders as the German text of each key", () => {
    const mismatches = [...german]
      .filter(
        ([key, text]) => placeholders(english.get(key) ?? "").join() !== placeholders(text).join(),
      )
      .map(([key]) => key);
    expect(mismatches).toEqual([]);
  });
});
