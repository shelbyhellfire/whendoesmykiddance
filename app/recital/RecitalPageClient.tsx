"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Papa from "papaparse";
import { useEffect, useMemo, useState } from "react";
import CopyLinkButton from "../components/CopyLinkButton";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import PageHeader from "../components/PageHeader";

interface LineupEntry {
  show: string;
  position: number;
  title: string;
  kind: "team" | "class" | "unknown";
  groups: string[];
  teams: string[];
}

const groupColors = [
  { bg: "bg-cyan-600", light: "bg-cyan-50", border: "border-cyan-300" },
  { bg: "bg-rose-400", light: "bg-rose-50", border: "border-rose-300" },
  { bg: "bg-orange-500", light: "bg-orange-50", border: "border-orange-300" },
  { bg: "bg-violet-600", light: "bg-violet-50", border: "border-violet-300" },
  {
    bg: "bg-emerald-600",
    light: "bg-emerald-50",
    border: "border-emerald-300",
  },
];

// "Starbursts Jazz" in group "Starbursts" -> "Jazz"; otherwise the full name
const styleLabel = (group: string, team: string) =>
  team.toLowerCase().startsWith(group.toLowerCase() + " ")
    ? team.slice(group.length + 1)
    : team;

function PositionBadge({
  position,
  className,
}: {
  position: number;
  className?: string;
}) {
  return (
    <div
      className={`shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-white ${
        className ?? "bg-gray-400"
      }`}
    >
      {position}
    </div>
  );
}

const parseCsv = async (url: string) => {
  const text = await fetch(url).then((r) => r.text());
  return Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
  }).data;
};

export default function RecitalPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [teamRows, setTeamRows] = useState<Record<string, string>[]>([]);
  const [lineup, setLineup] = useState<LineupEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(true);

  const selected = useMemo(
    () => (searchParams.get("team") || "").split("|").filter(Boolean),
    [searchParams],
  );

  useEffect(() => {
    Promise.all([parseCsv("/recital-teams.csv"), parseCsv("/recital.csv")])
      .then(([teams, lineupRows]) => {
        setTeamRows(teams);
        setLineup(
          lineupRows.map((r) => ({
            show: r.show,
            position: Number(r.position),
            title: r.title,
            kind: r.kind as LineupEntry["kind"],
            groups: r.groups ? r.groups.split("|") : [],
            teams: r.teams ? r.teams.split("|") : [],
          })),
        );
        setLoading(false);
      })
      .catch((err) => {
        console.error("Fetch error:", err);
        setError("Error loading recital data");
        setLoading(false);
      });
  }, []);

  const groups = useMemo(
    () => Array.from(new Set(teamRows.map((r) => r.group))).sort(),
    [teamRows],
  );
  const shows = useMemo(
    () => Array.from(new Set(lineup.map((e) => e.show))),
    [lineup],
  );

  const setSelected = (next: string[]) => {
    const params = new URLSearchParams();
    if (next.length) params.set("team", next.join("|"));
    const qs = params.toString();
    router.replace(qs ? `/recital?${qs}` : "/recital", { scroll: false });
  };

  const toggle = (group: string) =>
    setSelected(
      selected.includes(group)
        ? selected.filter((g) => g !== group)
        : [...selected, group],
    );

  if (loading) return <LoadingState message="Loading recital..." />;
  if (error) return <ErrorState message={error} />;

  const colorFor = (group: string) => {
    const i = selected.indexOf(group);
    return i >= 0 ? groupColors[i % groupColors.length] : null;
  };
  const selectedGroupOf = (e: LineupEntry) =>
    e.groups.find((g) => selected.includes(g));

  const visibleGroups = groups.filter((g) =>
    g.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  const unmatched = selected.filter(
    (g) => !lineup.some((e) => e.groups.includes(g)),
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-500 to-pink-500 md:p-8">
      <div className="max-w-4xl mx-auto">
        <PageHeader
          title="Recital Lineup"
          description="Pick your teams to see which show they're in and where"
          leftLink={{ href: "/", label: "Home", icon: "back" }}
          copyLinkButton={
            selected.length ? <CopyLinkButton variant="compact" /> : undefined
          }
        >
          {pickerOpen ? (
            <>
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search teams..."
                className="w-full border border-gray-300 rounded-lg px-3 py-3 text-gray-800 mb-3"
              />
              <div className="flex flex-wrap gap-2">
                {visibleGroups.map((group) => {
                  const color = colorFor(group);
                  return (
                    <button
                      key={group}
                      type="button"
                      onClick={() => toggle(group)}
                      className={`px-4 py-2 rounded-full text-sm border cursor-pointer ${
                        color
                          ? `${color.bg} text-white border-transparent`
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {group}
                    </button>
                  );
                })}
                {visibleGroups.length === 0 && (
                  <p className="text-sm text-gray-500">No teams match.</p>
                )}
              </div>
              {selected.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="mt-4 w-full py-3 rounded-lg bg-purple-600 text-white font-semibold cursor-pointer"
                >
                  Done ({selected.length} selected)
                </button>
              )}
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {selected.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => toggle(group)}
                  className={`px-4 py-2 rounded-full text-sm text-white cursor-pointer ${colorFor(group)?.bg}`}
                >
                  {group} ✕
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="px-4 py-2 rounded-full text-sm border border-purple-600 text-purple-700 cursor-pointer"
              >
                + Add / change teams
              </button>
            </div>
          )}

          <label className="flex items-center gap-2 mt-4 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
            />
            Show full lineup (selected teams highlighted)
          </label>

          <div className="my-6 border-t border-gray-200"></div>

          {selected.length === 0 && !showAll && (
            <p className="text-gray-600 text-center py-8">
              Select one or more teams above to see their routines.
            </p>
          )}

          {unmatched.length > 0 && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
              Not found in any show lineup: {unmatched.join(", ")}
            </p>
          )}

          <div className="space-y-8">
            {shows.map((show) => {
              const showEntries = lineup
                .filter((e) => e.show === show)
                .sort((a, b) => a.position - b.position);
              const entries = showAll
                ? showEntries
                : showEntries.filter((e) => selectedGroupOf(e));
              if (entries.length === 0) return null;
              return (
                <section key={show}>
                  <h2 className="text-lg font-bold text-gray-800 mb-3">
                    Show {show}{" "}
                    <span className="text-sm font-normal text-gray-500">
                      ({showEntries.length} routines)
                    </span>
                  </h2>
                  <div className="space-y-2">
                    {entries.map((entry) => {
                      const group = selectedGroupOf(entry);
                      const color = group ? colorFor(group) : null;
                      const ambiguous =
                        entry.kind === "team" && entry.groups.length > 1;
                      const label = group
                        ? `${group} · ${styleLabel(
                            group,
                            entry.teams[entry.groups.indexOf(group)] ?? group,
                          )}`
                        : entry.kind === "class"
                          ? "Recreational class"
                          : entry.kind === "unknown"
                            ? "Not matched to a team"
                            : entry.teams.join(" / ");
                      return (
                        <div
                          key={`${entry.show}-${entry.position}`}
                          className={`flex items-center gap-4 rounded-lg border-2 p-3 ${
                            color
                              ? `${color.light} ${color.border}`
                              : "bg-white border-gray-200 opacity-70"
                          } ${ambiguous && color ? "border-dashed" : ""}`}
                        >
                          <PositionBadge
                            position={entry.position}
                            className={color?.bg}
                          />
                          <div>
                            <p className="font-semibold text-gray-800">
                              {entry.title}
                            </p>
                            <p className="text-sm text-gray-600">{label}</p>
                            {ambiguous && group && (
                              <p className="text-xs text-amber-700 mt-1">
                                Same song title as{" "}
                                {entry.groups
                                  .filter((g) => g !== group)
                                  .join(", ")}
                                , so this may not be yours.
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
          <p className="text-xs text-gray-500 text-center mt-6">
            Recital times are not available. Routines are shown in show order
            only.
          </p>
        </PageHeader>
      </div>
    </div>
  );
}
