import * as assert from "node:assert/strict";
import {
  collectOwnerNames,
  detectOwnerFormat,
  inferFileOwnerFormat,
  isValidOwnerForFormat,
  OwnerFormat,
  replaceTaskOwner,
} from "../../src/owner";

const allFormats: OwnerFormat[] = ["braces", "parentheses", "at"];

describe("task owner assignment", () => {
  it("detects owner format and infers file format from sibling tasks", () => {
    assert.equal(detectOwnerFormat("{Alice}: fix", allFormats), "braces");
    assert.equal(detectOwnerFormat("(Alice) fix", allFormats), "parentheses");
    assert.equal(detectOwnerFormat("@Alice fix", allFormats), "at");
    assert.equal(detectOwnerFormat("no owner here", allFormats), null);

    const inferred = inferFileOwnerFormat(
      [
        { after: "unowned task", owner: "" },
        { after: "(Alice): owned task", owner: "Alice" },
      ],
      allFormats
    );
    assert.equal(inferred, "parentheses");
    assert.equal(inferFileOwnerFormat([{ after: "plain", owner: "" }], ["at", "braces"]), "at");
  });

  it("replaces an existing owner while preserving its format and comment syntax", () => {
    assert.equal(
      replaceTaskOwner("  // TODO(Alice): fix retry", 5, "TODO", "Bob", allFormats),
      "  // TODO(Bob): fix retry"
    );
    assert.equal(
      replaceTaskOwner("  // TODO {Alice}: fix retry", 5, "TODO", "Bob", allFormats),
      "  // TODO {Bob}: fix retry"
    );
    assert.equal(
      replaceTaskOwner("  # TODO @Alice fix retry", 4, "TODO", "Bob", allFormats),
      "  # TODO @Bob fix retry"
    );
    assert.equal(
      replaceTaskOwner("/* TODO(Alice): fix */", 3, "TODO", "Bob", allFormats),
      "/* TODO(Bob): fix */"
    );
  });

  it("adds an owner to an unowned task using the preferred format", () => {
    assert.equal(
      replaceTaskOwner("// TODO: fix retry", 3, "TODO", "Bob", allFormats, "parentheses"),
      "// TODO(Bob): fix retry"
    );
    assert.equal(
      replaceTaskOwner("// TODO: fix retry", 3, "TODO", "Bob", allFormats, "braces"),
      "// TODO {Bob}: fix retry"
    );
    assert.equal(
      replaceTaskOwner("// TODO fix retry", 3, "TODO", "Bob", allFormats, "at"),
      "// TODO @Bob fix retry"
    );
    assert.equal(
      replaceTaskOwner("- [ ] ship it", 2, "[ ]", "Bob", allFormats, "parentheses"),
      "- [ ] (Bob) ship it"
    );
  });

  it("removes an existing owner cleanly", () => {
    assert.equal(replaceTaskOwner("// TODO(Alice): fix", 3, "TODO", "", allFormats), "// TODO: fix");
    assert.equal(replaceTaskOwner("// TODO {Alice}: fix", 3, "TODO", "", allFormats), "// TODO: fix");
    assert.equal(replaceTaskOwner("// TODO {Alice} fix", 3, "TODO", "", allFormats), "// TODO fix");
    assert.equal(replaceTaskOwner("// TODO: {Alice} fix", 3, "TODO", "", allFormats), "// TODO: fix");
    assert.equal(replaceTaskOwner("// TODO - @Alice fix", 3, "TODO", "", allFormats), "// TODO - fix");
    assert.equal(replaceTaskOwner("// TODO @Alice", 3, "TODO", "", allFormats), "// TODO");
  });

  it("returns null for out-of-bounds or mismatched tags and deduplicates owner names", () => {
    assert.equal(replaceTaskOwner("// FIXME: x", 3, "TODO", "Bob", allFormats), null);
    assert.equal(replaceTaskOwner("// TODO", 99, "TODO", "Bob", allFormats), null);
    assert.deepEqual(collectOwnerNames(["bob", "Alice", "Bob"], ["charlie", "alice"]), [
      "Alice",
      "bob",
      "charlie",
    ]);
  });

  it("rejects names that cannot round-trip through parseOwner for the target format", () => {
    assert.equal(isValidOwnerForFormat("Kay Wells", "braces"), true);
    assert.equal(isValidOwnerForFormat("Kay Wells", "parentheses"), false);
    assert.equal(isValidOwnerForFormat("Kay Wells", "at"), false);
    assert.equal(isValidOwnerForFormat("O'Brien", "braces"), false);
    assert.equal(isValidOwnerForFormat("José", "braces"), false);

    assert.equal(replaceTaskOwner("// TODO @Alice: fix", 3, "TODO", "Kay Wells", allFormats), null);
    assert.equal(replaceTaskOwner("// TODO(Alice): fix", 3, "TODO", "Kay Wells", allFormats), null);
    assert.equal(replaceTaskOwner("// TODO: fix", 3, "TODO", "O'Brien", allFormats, "braces"), null);
    assert.equal(replaceTaskOwner("// TODO: fix", 3, "TODO", "José", allFormats, "braces"), null);
    assert.equal(
      replaceTaskOwner("// TODO: fix", 3, "TODO", "Kay Wells", allFormats, "braces"),
      "// TODO {Kay Wells}: fix"
    );
  });
});
