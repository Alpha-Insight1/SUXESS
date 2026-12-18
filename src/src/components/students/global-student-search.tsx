"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, User, X, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type StudentHit = {
  id: string;
  full_name: string;
  admission_number: string;
  class_name: string | null;
  parent_name: string | null;
  parent_phone: string | null;
  status: string | null;
  campuses?: { short_name?: string | null; name?: string | null } | null;
};

export function GlobalStudentSearch({
  lockedCampusId,
  className,
}: {
  lockedCampusId?: string | null;
  className?: string;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hits, setHits] = useState<StudentHit[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const router = useRouter();
  const supabase = createClient();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(
    async (term: string) => {
      const t = term.trim();
      if (t.length < 2) {
        setHits([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      let query = supabase
        .from("students")
        .select(
          "id, full_name, admission_number, class_name, parent_name, parent_phone, status, campuses(short_name, name)"
        )
        .or(
          `full_name.ilike.%${t}%,admission_number.ilike.%${t}%,parent_phone.ilike.%${t}%,parent_name.ilike.%${t}%`
        )
        .order("full_name")
        .limit(8);

      if (lockedCampusId) {
        query = query.eq("campus_id", lockedCampusId);
      }

      const { data, error } = await query;
      setLoading(false);
      if (error) {
        setHits([]);
        return;
      }
      setHits((data as StudentHit[]) || []);
      setActiveIdx(0);
    },
    [lockedCampusId, supabase]
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.trim().length < 2) {
      setHits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(() => search(q), 280);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [q, search]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  // Cmd/Ctrl+K focus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (id: string) => {
    setOpen(false);
    setQ("");
    setHits([]);
    router.push(`/students/${id}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open || hits.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % hits.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + hits.length) % hits.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(hits[activeIdx].id);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className={cn("relative w-full max-w-xl", className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search student by name, admission no, or phone…"
          className="w-full pl-10 pr-20 py-2.5 bg-white border border-gray-200 rounded-xl text-sm shadow-sm outline-none focus:ring-2 focus:ring-brand-green/30 focus:border-brand-green transition"
          autoComplete="off"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {loading && (
            <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
          )}
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setHits([]);
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              aria-label="Clear"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-[10px] font-medium text-gray-400">
            ⌘K
          </kbd>
        </div>
      </div>

      {open && (q.trim().length >= 2 || hits.length > 0) && (
        <div className="absolute z-50 mt-1.5 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
          {loading && hits.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-gray-400">
              Searching…
            </p>
          ) : hits.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-gray-400">
              No students found for “{q.trim()}”
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {hits.map((s, i) => {
                const camp = s.campuses;
                const campus =
                  camp?.short_name || camp?.name || null;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => go(s.id)}
                      onMouseEnter={() => setActiveIdx(i)}
                      className={cn(
                        "w-full flex items-start gap-3 px-3 py-2.5 text-left transition",
                        i === activeIdx
                          ? "bg-green-50"
                          : "hover:bg-gray-50"
                      )}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-800">
                        <User className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-gray-900 truncate">
                          {s.full_name}
                          {s.status && s.status !== "active" && (
                            <span className="ml-1.5 text-[10px] font-normal uppercase text-amber-600">
                              {s.status}
                            </span>
                          )}
                        </span>
                        <span className="block text-xs text-gray-500 truncate">
                          {s.admission_number}
                          {s.class_name ? ` · ${s.class_name}` : ""}
                          {campus ? ` · ${campus}` : ""}
                        </span>
                        {(s.parent_name || s.parent_phone) && (
                          <span className="block text-xs text-gray-400 truncate">
                            {s.parent_name}
                            {s.parent_phone ? ` · ${s.parent_phone}` : ""}
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] text-brand-green font-medium shrink-0 mt-1">
                        View profile
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="border-t px-3 py-1.5 text-[10px] text-gray-400 bg-gray-50">
            ↑↓ to navigate · Enter to open profile · Esc to close
          </div>
        </div>
      )}
    </div>
  );
}
