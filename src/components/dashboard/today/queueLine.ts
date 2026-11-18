/**
 * The line under "Today". It describes the queue on screen (mine or the
 * team's) and never says "clear" while the team has overdue tasks: on 15 Nov
 * QA read "Your queue is clear." beside a tile showing 7 overdue tasks, which
 * were other people's.
 */
export interface QueueLineInput {
  /** Whose tasks the queue shows. */
  scope: "me" | "all";
  /** Open tasks in that queue. */
  open: number;
  /** Overdue tasks in that queue. */
  overdue: number;
  /** Overdue tasks on the whole team (null while the figures load). */
  teamOverdue: number | null;
}

const tasks = (n: number) => `${n} open task${n === 1 ? "" : "s"}`;

export function queueLine({ scope, open, overdue, teamOverdue }: QueueLineInput): string {
  if (open > 0) return `${tasks(open)}${overdue ? `, ${overdue} overdue` : ""}.`;
  if (scope === "all") return "No open tasks on the team.";
  if (teamOverdue && teamOverdue > 0) {
    return `You have no open tasks. The team has ${teamOverdue} overdue: open the team queue to see ${teamOverdue === 1 ? "it" : "them"}.`;
  }
  return "Your queue is clear.";
}
