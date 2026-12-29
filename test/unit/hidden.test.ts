import * as assert from "assert";
import { addHidden, hiddenEntriesForNodes, withoutHidden } from "../../src/hidden";
import { TaskRecord } from "../../src/model";

function task(relativePath: string, line: number): TaskRecord {
  return {
    relativePath,
    line,
    column: 0,
    tag: "TODO",
    after: ":",
    message: "item " + line,
    owner: "",
    priority: 0,
    before: "",
    lineText: "// TODO: item " + line
  };
}

describe("hiddenEntriesForNodes", function () {
  it("maps a task node to its file entry and hides all tasks in that file", function () {
    const tasks = [task("src/a.ts", 1), task("src/a.ts", 5), task("src/b.ts", 2)];
    const entries = hiddenEntriesForNodes([
      { kind: "task", path: "src/a.ts", task: { relativePath: "src/a.ts" } }
    ]);
    assert.deepStrictEqual(entries, [{ kind: "file", path: "src/a.ts" }]);
    const remaining = withoutHidden(tasks, addHidden([], entries));
    assert.deepStrictEqual(remaining.map((t) => t.relativePath), ["src/b.ts"]);
  });

  it("supports multiple selected task nodes and deduplicates same-file tasks", function () {
    const tasks = [task("src/a.ts", 1), task("src/a.ts", 5), task("src/b.ts", 2), task("src/c.ts", 3)];
    const entries = hiddenEntriesForNodes([
      { kind: "task", path: "", task: { relativePath: "src/a.ts" } },
      { kind: "task", path: "", task: { relativePath: "src/a.ts" } },
      { kind: "task", path: "", task: { relativePath: "src/b.ts" } }
    ]);
    const hidden = addHidden([], entries);
    assert.deepStrictEqual(hidden, [
      { kind: "file", path: "src/a.ts" },
      { kind: "file", path: "src/b.ts" }
    ]);
    const remaining = withoutHidden(tasks, hidden);
    assert.deepStrictEqual(remaining.map((t) => t.relativePath), ["src/c.ts"]);
  });

  it("preserves folder and file nodes while ignoring group nodes", function () {
    const entries = hiddenEntriesForNodes([
      { kind: "folder", path: "src/legacy" },
      { kind: "file", path: "README.md" },
      { kind: "tag", path: "" },
      { kind: "owner", path: "" }
    ]);
    assert.deepStrictEqual(entries, [
      { kind: "folder", path: "src/legacy" },
      { kind: "file", path: "README.md" }
    ]);
  });
});
