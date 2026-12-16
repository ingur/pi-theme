import { stripVTControlCharacters } from "node:util";
import type { ExtensionAPI, Theme, ThemeColor } from "@earendil-works/pi-coding-agent";
import { mixColors, visibleWidth } from "@earendil-works/pi-tui";

interface Item { keep: number; text: string }

const COUNTS: Record<string, { keep: number; icon: string; color: ThemeColor }> = {
  job: { keep: 4, icon: "\u{f0493}", color: "syntaxType" },
  subagent: { keep: 3, icon: "\u{f167a}", color: "mdLink" },
};
const LEVELS: Record<string, ThemeColor> = { low: "mdLink", medium: "syntaxType", high: "warning", max: "error" };

const short = (id: string) => id.split("/").at(-1)!.replace(/^claude-([a-z]+)-(\d+)(?:[-.](\d{1,2}))?$/, (_, name, major, minor) => `${name} ${major}${minor ? `.${minor}` : ""}`);

function drawLevel(level: string, theme: Theme) {
  if (level === "xhigh") return theme.style(level, { fg: mixColors(theme.colors.warning, theme.colors.error, 0.5) });
  return theme.fg(LEVELS[level] ?? "dim", level);
}

function drawStatus(key: string, status: string, theme: Theme): Item {
  const text = stripVTControlCharacters(status).replace(/\s+/g, " ").trim(), known = COUNTS[key], count = parseInt(text);
  if (known && count) return { keep: known.keep, text: theme.fg(known.color, `${known.icon} ${count}`) };
  return { keep: 0, text: theme.fg("dim", text) };
}

function drawContext(percent: number | undefined, theme: Theme) {
  const full = Math.round(percent ?? 0), pie = String.fromCodePoint(0xf0a9e + Math.min(7, Math.floor(full / 12.5)));
  return theme.fg(full >= 90 ? "error" : full >= 70 ? "warning" : "success", `${pie} ${percent === undefined ? "?" : full}%`);
}

export function fit(left: Item[], right: Item[], gap: string, width: number) {
  for (let least = 0; ; least++) {
    const [start, end] = [left, right].map(items => items.filter(({ keep }) => keep >= least).map(({ text }) => text).join(gap));
    const space = width - visibleWidth(start) - visibleWidth(end);
    if (space >= (start && end ? 3 : 0)) return start + " ".repeat(space) + end;
  }
}

export default function (pi: ExtensionAPI) {
  pi.on("session_start", (_event, ctx) => {
    if (ctx.mode !== "tui") return;
    let leaf: unknown, model: unknown, percent: number | undefined;
    const context = () => {
      const now = ctx.sessionManager.getLeafId();
      if (now !== leaf || ctx.model !== model) percent = ctx.getContextUsage()?.percent ?? undefined;
      [leaf, model] = [now, ctx.model];
      return percent;
    };
    ctx.ui.setFooter((_tui, theme, data) => ({
      invalidate() {},
      render(width) {
        const branch = data.getGitBranch();
        const left = [{ keep: 5, text: theme.fg("accent", `\u{f0674} ${ctx.model ? short(ctx.model.id) : "no model"}`) }];
        if (ctx.model?.reasoning) left.push({ keep: 2, text: drawLevel(pi.getThinkingLevel(), theme) });
        const right = [...data.getExtensionStatuses()].map(([key, status]) => drawStatus(key, status, theme)).sort((a, b) => b.keep - a.keep);
        if (branch) right.push({ keep: 1, text: theme.fg("warning", ` ${branch}`) });
        right.push({ keep: 6, text: drawContext(context(), theme) });
        return [fit(left, right, theme.fg("dim", " · "), width)];
      },
    }));
  });
}
