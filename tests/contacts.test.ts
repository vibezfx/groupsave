import { expect, it } from "vitest";
import { parse, formatFile } from "../src/contacts";
it("normalises Nigerian numbers and round-trips both downloads", async () => {
  const { people, duplicates, invalid } = await parse(
    'Name,Phone\n"A, B",08012345678\nC,+2348012345678\nE,2348012345678\nF,abc',
    "test",
  );
  expect(duplicates).toBe(2);
  expect(invalid).toBe(1);
  for (const fmt of ["VCF", "CSV"])
    expect((await parse(formatFile(people, "", fmt), "test")).people).toEqual(
      people,
    );
});
