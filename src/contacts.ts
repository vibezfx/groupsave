export type Person = {
  name: string;
  phone?: string;
  id: string;
  hash: string;
  last?: string;
};
export function normalize(value: string) {
  let digits = value
    .trim()
    .replace(/^tel:/i, "")
    .replace(/[ ()\u00a0.\-]/g, "")
    .replace(/^\+/, "")
    .replace(/^00/, "")
    .replace(/^0(?=\d{10}$)/, "234");
  return /^[1-9]\d{7,14}$/.test(digits) ? "+" + digits : "";
}
export async function digest(value: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
function csv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && c === ",") {
      row.push(field);
      field = "";
    } else if (!quoted && c === "\n") {
      rows.push([...row, field]);
      row = [];
      field = "";
    } else field += c;
  }
  if (quoted) throw Error("Unclosed quote in CSV.");
  rows.push([...row, field]);
  return rows;
}
export async function parse(text: string, user: string) {
  const entries = new Map<string, string>();
  let duplicates = 0,
    invalid = 0;
  function add(name: string, num: string) {
    const phone = normalize(num);
    if (!phone) {
      invalid++;
      return;
    }
    if (entries.has(phone)) {
      duplicates++;
      return;
    }
    entries.set(
      phone,
      name
        .replace(/[\x00-\x1f]/g, " ")
        .trim()
        .slice(0, 100) || "Contact " + (entries.size + 1),
    );
  }
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (/^BEGIN:VCARD/im.test(text)) {
    for (const card of text.replace(/\n[ \t]/g, "").split(/END:VCARD/i)) {
      const name = (
        card.match(/^(?:item\d+\.)?FN(?:;[^:\n]*)?:(.*)$/im)?.[1] || ""
      ).replace(/\\([,;\\])/g, "$1");
      for (const field of card.matchAll(
        /^(?:item\d+\.)?TEL(?:;[^:\n]*)?:(.*)$/gim,
      ))
        add(name, field[1]);
    }
  } else {
    const [headers, ...rows] = csv(text);
    const n = headers.findIndex((h) => /^(full )?name$/i.test(h.trim())),
      p = headers.findIndex((h) =>
        /^(phone( number| 1 - value)?|mobile|number|tel)$/i.test(h.trim()),
      );
    if (p < 0) throw Error("Use a VCF or CSV with Name and Phone columns.");
    for (const row of rows)
      if (row.some(Boolean)) add(row[n] || "", row[p] || "");
  }
  if (!entries.size || entries.size > 5000)
    throw Error("Choose a file containing 1–5,000 valid phone numbers.");
  const people: Person[] = await Promise.all(
    [...entries].map(async ([phone, name]) => {
      const hash = await digest(user + phone);
      return { phone, name, id: hash, hash };
    }),
  );
  return { people, duplicates, invalid };
}
const clean = (s: string) => s.replace(/[\x00-\x1f]/g, " ").trim();
export function formatFile(rows: Person[], prefix: string, format: string) {
  const escape = (s: string) => s.replace(/[\\,;]/g, "\\$&");
  const csvName = (s: string) =>
    '"' + s.replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
  return (
    (format === "CSV" ? "Name,Phone\r\n" : "") +
    rows
      .map((row) => {
        const name = clean(prefix + " " + row.name),
          phone = normalize(row.phone || "");
        if (!phone)
          throw Error("A phone number is missing. Refresh and try again.");
        const v = escape(name);
        return format === "CSV"
          ? csvName(name) + "," + phone.slice(1) + "\r\n"
          : "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:" +
              v +
              "\r\nN:;" +
              v +
              ";;;\r\nTEL;TYPE=CELL:" +
              phone +
              "\r\nEND:VCARD\r\n";
      })
      .join("")
  );
}
