import { unstable_cache, revalidateTag } from "next/cache";

type Row = Record<string, unknown>;
type TableName =
  | "schools"
  | "users"
  | "groups"
  | "students"
  | "memorization_logs"
  | "certificates";

const ALL_TABLES: TableName[] = [
  "schools",
  "users",
  "groups",
  "students",
  "memorization_logs",
  "certificates",
];

type QueryResponse = {
  data: unknown;
  error: { message: string; code?: string } | null;
  count?: number | null;
};

export function isGasDbMode(): boolean {
  return Boolean(
    process.env.GAS_WEBAPP_URL && !process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

async function callGas(payload: Record<string, unknown>): Promise<{
  ok: boolean;
  data?: Record<string, Row[]>;
  message?: string;
}> {
  const url = process.env.GAS_WEBAPP_URL;
  if (!url) throw new Error("GAS_WEBAPP_URL belum diisi.");

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      secret: process.env.GAS_API_SECRET ?? "",
      ...payload,
    }),
    redirect: "follow",
    cache: "no-store",
  });

  const text = await res.text();
  try {
    return JSON.parse(text) as {
      ok: boolean;
      data?: Record<string, Row[]>;
      message?: string;
    };
  } catch {
    throw new Error(
      "Respon Google Apps Script bukan JSON. Pastikan Deploy Web App menggunakan akses 'Siapa saja (Anyone)' dan URL berakhir dengan /exec."
    );
  }
}

// 1) In-memory snapshot + in-flight promise deduplication
let memorySnapshot: { data: Record<string, Row[]>; expiresAt: number } | null =
  null;
let inFlightSnapshot: Promise<Record<string, Row[]>> | null = null;

// 2) Vercel Data Cache (persisten antar serverless invocations, TTL 300 detik, auto-invalidate saat CRUD)
const getCachedSnapshotFromVercel = unstable_cache(
  async (): Promise<Record<string, Row[]>> => {
    const resp = await callGas({ action: "db_read", tables: ALL_TABLES });
    if (!resp.ok || !resp.data) {
      throw new Error(resp.message || "Gagal membaca Google Sheets.");
    }
    return resp.data;
  },
  ["gas-db-full-snapshot-v2"],
  {
    revalidate: 300,
    tags: ["gas-db"],
  }
);

async function fetchAllTables(): Promise<Record<string, Row[]>> {
  const now = Date.now();
  if (memorySnapshot && now < memorySnapshot.expiresAt) {
    return memorySnapshot.data;
  }

  if (!inFlightSnapshot) {
    inFlightSnapshot = getCachedSnapshotFromVercel()
      .then((data) => {
        // Clone ringan agar mutasi write-through aman
        const cloned: Record<string, Row[]> = {};
        for (const t of ALL_TABLES) {
          cloned[t] = Array.isArray(data[t])
            ? data[t].map((r) => ({ ...r }))
            : [];
        }
        memorySnapshot = { data: cloned, expiresAt: Date.now() + 30_000 };
        return cloned;
      })
      .finally(() => {
        inFlightSnapshot = null;
      });
  }

  return inFlightSnapshot;
}

/**
 * Update snapshot di memori lokal tanpa langsung menghapus Vercel Data Cache,
 * khusus untuk proses login cepat sebelum `after()` menyelesaikan sinkronisasi ke Sheets.
 */
export function patchMemoryRowImmediate(
  table: TableName,
  id: string,
  updates: Row
) {
  if (!memorySnapshot) return;
  const current = memorySnapshot.data[table] ?? [];
  memorySnapshot = {
    data: {
      ...memorySnapshot.data,
      [table]: current.map((row) =>
        String(row.id) === id ? { ...row, ...updates } : row
      ),
    },
    expiresAt: Date.now() + 30_000,
  };
}

/**
 * Write-Through Cache:
 * Memperbarui snapshot di memori secara langsung setelah Google Sheets sukses menulis,
 * sehingga `revalidatePath()` di dalam Server Action yang sama selesai dalam 0ms
 * tanpa perlu melakukan HTTP roundtrip kedua ke Google Apps Script.
 */
function commitWriteThrough(
  table: TableName,
  mutator: ((rows: Row[]) => Row[]) | null
) {
  if (memorySnapshot && mutator) {
    const current = memorySnapshot.data[table] ?? [];
    memorySnapshot = {
      data: {
        ...memorySnapshot.data,
        [table]: mutator(current),
      },
      expiresAt: Date.now() + 30_000,
    };
  } else {
    memorySnapshot = null;
  }
  inFlightSnapshot = null;
  try {
    revalidateTag("gas-db");
  } catch {
    // Aman diabaikan di luar konteks request Next.js
  }
}

function getNestedValue(obj: Row, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Row)) {
      return (acc as Row)[key];
    }
    return undefined;
  }, obj);
}

function hydrate(
  table: TableName,
  row: Row,
  all: Record<string, Row[]>
): Row {
  const copy: Row = { ...row };
  const users = all.users ?? [];
  const groups = all.groups ?? [];
  const students = all.students ?? [];

  if (table === "groups") {
    const t = users.find((u) => u.id === row.teacher_id) ?? null;
    copy.teacher = t ? { id: t.id, name: t.name, username: t.username } : null;
  } else if (table === "students") {
    const g = groups.find((gr) => gr.id === row.group_id) ?? null;
    const t = g ? users.find((u) => u.id === g.teacher_id) ?? null : null;
    copy.group = g
      ? {
          id: g.id,
          name: g.name,
          academic_year: g.academic_year,
          teacher_id: g.teacher_id,
          teacher: t ? { id: t.id, name: t.name } : null,
        }
      : null;
  } else if (table === "memorization_logs") {
    const s = students.find((st) => st.id === row.student_id) ?? null;
    const g = s ? groups.find((gr) => gr.id === s.group_id) ?? null : null;
    const t = users.find((u) => u.id === row.teacher_id) ?? null;
    copy.student = s
      ? {
          id: s.id,
          nis: s.nis,
          full_name: s.full_name,
          photo_url: s.photo_url ?? null,
          group_id: s.group_id,
          group: g ? { id: g.id, name: g.name } : null,
        }
      : null;
    copy.teacher = t ? { id: t.id, name: t.name } : null;
  } else if (table === "certificates") {
    const s = students.find((st) => st.id === row.student_id) ?? null;
    const g = s ? groups.find((gr) => gr.id === s.group_id) ?? null : null;
    copy.student = s
      ? {
          id: s.id,
          nis: s.nis,
          full_name: s.full_name,
          group_id: s.group_id,
          group: g
            ? { id: g.id, name: g.name, teacher_id: g.teacher_id }
            : null,
        }
      : null;
  }
  return copy;
}

class GasQueryBuilder implements PromiseLike<QueryResponse> {
  private table: TableName;
  private mode: "select" | "insert" | "update" | "delete" = "select";
  private filters: ((row: Row) => boolean)[] = [];
  private eqFilters = new Map<string, unknown>();
  private hasNonEqFilter = false;
  private orders: { col: string; ascending: boolean }[] = [];
  private limitVal: number | null = null;
  private singleMode = false;
  private headOnly = false;
  private wantCount = false;
  private payload: unknown = null;

  constructor(table: TableName) {
    this.table = table;
  }

  select(_cols?: string, opts?: { count?: "exact"; head?: boolean }) {
    this.mode = "select";
    if (opts?.count === "exact") this.wantCount = true;
    if (opts?.head) this.headOnly = true;
    return this;
  }

  insert(data: Row | Row[]) {
    this.mode = "insert";
    this.payload = data;
    return this;
  }

  update(data: Row) {
    this.mode = "update";
    this.payload = data;
    return this;
  }

  delete() {
    this.mode = "delete";
    return this;
  }

  eq(col: string, val: unknown) {
    this.eqFilters.set(col, val);
    this.filters.push((row) => getNestedValue(row, col) === val);
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.hasNonEqFilter = true;
    this.filters.push((row) => vals.includes(getNestedValue(row, col)));
    return this;
  }

  gte(col: string, val: string | number) {
    this.hasNonEqFilter = true;
    this.filters.push((row) => {
      const v = getNestedValue(row, col);
      return v !== null && v !== undefined && String(v) >= String(val);
    });
    return this;
  }

  lte(col: string, val: string | number) {
    this.hasNonEqFilter = true;
    this.filters.push((row) => {
      const v = getNestedValue(row, col);
      return v !== null && v !== undefined && String(v) <= String(val);
    });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, ascending: opts?.ascending ?? true });
    return this;
  }

  limit(n: number) {
    this.limitVal = n;
    return this;
  }

  single() {
    this.singleMode = true;
    return this;
  }

  private isDirectSingleIdMutation(): string | null {
    if (
      !this.hasNonEqFilter &&
      this.filters.length === 1 &&
      this.eqFilters.size === 1 &&
      this.eqFilters.has("id")
    ) {
      const rawId = this.eqFilters.get("id");
      if (typeof rawId === "string" && rawId.length > 0) {
        return rawId;
      }
    }
    return null;
  }

  private async execute(): Promise<QueryResponse> {
    try {
      // FAST-PATH 1: INSERT langsung + write-through cache
      if (this.mode === "insert") {
        const nowIso = new Date().toISOString();
        const rawRows = Array.isArray(this.payload)
          ? (this.payload as Row[])
          : [this.payload as Row];
        const rows = rawRows.map((r) => ({
          ...r,
          id:
            typeof r.id === "string" && r.id.length > 0
              ? r.id
              : crypto.randomUUID(),
          ...(this.table !== "schools" && !r.created_at
            ? { created_at: nowIso }
            : {}),
        }));

        const resp = await callGas({
          action: "db_insert",
          table: this.table,
          rows,
        });
        if (!resp.ok) {
          return {
            data: null,
            error: { message: resp.message ?? "Insert gagal" },
          };
        }
        commitWriteThrough(this.table, (curr) => [...curr, ...rows]);
        return { data: rows, error: null };
      }

      // FAST-PATH 2: UPDATE berdasarkan `.eq("id", id)` tanpa perlu db_read pendahuluan
      const directId = this.isDirectSingleIdMutation();
      if (this.mode === "update" && directId) {
        const updates = this.payload as Row;
        const resp = await callGas({
          action: "db_update",
          table: this.table,
          id: directId,
          updates,
        });
        if (!resp.ok) {
          return {
            data: null,
            error: { message: resp.message ?? "Update gagal" },
          };
        }
        commitWriteThrough(this.table, (curr) =>
          curr.map((row) =>
            String(row.id) === directId ? { ...row, ...updates } : row
          )
        );
        return { data: null, error: null };
      }

      // FAST-PATH 3: DELETE berdasarkan `.eq("id", id)` tanpa perlu db_read pendahuluan
      if (this.mode === "delete" && directId) {
        const resp = await callGas({
          action: "db_delete",
          table: this.table,
          id: directId,
        });
        if (!resp.ok) {
          return {
            data: null,
            error: { message: resp.message ?? "Delete gagal" },
          };
        }
        commitWriteThrough(this.table, (curr) =>
          curr.filter((row) => String(row.id) !== directId)
        );
        return { data: null, error: null };
      }

      // SELECT (atau update/delete kompleks non-ID)
      const all = await fetchAllTables();
      const rawList = all[this.table] ?? [];

      const matched = rawList
        .map((r) => hydrate(this.table, r, all))
        .filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === "update") {
        const updates = this.payload as Row;
        const matchedIds = new Set(matched.map((m) => String(m.id)));
        for (const item of matched) {
          await callGas({
            action: "db_update",
            table: this.table,
            id: item.id,
            updates,
          });
        }
        commitWriteThrough(this.table, (curr) =>
          curr.map((row) =>
            matchedIds.has(String(row.id)) ? { ...row, ...updates } : row
          )
        );
        return { data: null, error: null };
      }

      if (this.mode === "delete") {
        const matchedIds = new Set(matched.map((m) => String(m.id)));
        for (const item of matched) {
          await callGas({
            action: "db_delete",
            table: this.table,
            id: item.id,
          });
        }
        commitWriteThrough(this.table, (curr) =>
          curr.filter((row) => !matchedIds.has(String(row.id)))
        );
        return { data: null, error: null };
      }

      let results = matched;
      const totalCount = results.length;

      for (const o of [...this.orders].reverse()) {
        results = results.sort((a, b) => {
          const av = String(getNestedValue(a, o.col) ?? "");
          const bv = String(getNestedValue(b, o.col) ?? "");
          return o.ascending ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }

      if (this.limitVal !== null) {
        results = results.slice(0, this.limitVal);
      }

      if (this.headOnly) {
        return {
          data: null,
          error: null,
          count: this.wantCount ? totalCount : null,
        };
      }

      if (this.singleMode) {
        if (results.length === 0) {
          return { data: null, error: { message: "Data tidak ditemukan" } };
        }
        return { data: results[0], error: null };
      }

      return {
        data: results,
        error: null,
        count: this.wantCount ? totalCount : undefined,
      };
    } catch (err) {
      return {
        data: null,
        error: {
          message:
            err instanceof Error ? err.message : "Kesalahan Google Sheets",
        },
      };
    }
  }

  then<TResult1 = QueryResponse, TResult2 = never>(
    onfulfilled?:
      | ((value: QueryResponse) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

export function createGasSupabaseClient() {
  return {
    from(table: TableName) {
      return new GasQueryBuilder(table);
    },
    auth: {
      admin: {
        async createUser(args: { email: string }) {
          return {
            data: { user: { id: crypto.randomUUID(), email: args.email } },
            error: null,
          };
        },
        async deleteUser() {
          return { data: null, error: null };
        },
      },
    },
  };
}
