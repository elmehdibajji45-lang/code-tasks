import { TaskRecord } from "./model";

export type FormattableTask = Pick<TaskRecord, "tag" | "message" | "relativePath" | "line"> & {
  owner?: string;
};

export function formatTaskLink(task: Pick<TaskRecord, "relativePath" | "line">): string {
  return `${task.relativePath}:${task.line + 1}`;
}

export function formatTaskMarkdown(task: FormattableTask): string {
  const checked = task.tag === "[x]" ? "x" : " ";
  const ownerPart = task.owner ? ` (${task.owner})` : "";
  const body = task.message ? `: ${task.message}` : "";
  return `- [${checked}] **${task.tag}**${ownerPart}${body} (\`${formatTaskLink(task)}\`)`;
}

export function formatTasksAsLinks(tasks: ReadonlyArray<Pick<TaskRecord, "relativePath" | "line">>): string {
  return tasks.map(formatTaskLink).join("\n");
}

export function formatTasksAsMarkdown(tasks: ReadonlyArray<FormattableTask>): string {
  return tasks.map(formatTaskMarkdown).join("\n");
}
