import { hashPin } from "@/lib/auth/parent-session";
import { hashPassword } from "@/lib/auth/staff-session";

export function isDemoMode(): boolean {
  return (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

type Row = Record<string, unknown>;

interface DemoStore {
  schools: Row[];
  users: Row[];
  groups: Row[];
  students: Row[];
  memorization_logs: Row[];
  certificates: Row[];
}

function createInitialStore(): DemoStore {
  const demoPinHash = hashPin("123456");
  const adminPassHash = hashPassword("admin123");
  const guruPassHash = hashPassword("guru123");

  return {
    schools: [
      {
        id: "school-1",
        name: "SMPIT Amal Insani Jepara",
        address:
          "Jl. KH. Moliki No. 3, Pengkol, Kec. Jepara, Kabupaten Jepara, Jawa Tengah",
        logo_url: "/logo-smpit.jpg",
        logo_file_id: null,
        leader_name: "H. Ahmad Sholihin, S.Pd.I",
        signature_url: null,
        signature_file_id: null,
        coordinator_name: "Ahmad Fauzi, S.Pd.I",
        coordinator_signature_url: null,
        coordinator_signature_file_id: null,
        banner_url: null,
        banner_file_id: null,
        grading_mode: "numeric",
        updated_at: new Date().toISOString(),
      },
    ],
    users: [
      {
        id: "00000000-0000-4000-8000-000000000001",
        name: "Koordinator Tahfidz (Admin)",
        username: "admin",
        password_hash: adminPassHash,
        role: "admin",
        is_active: true,
        created_at: "2026-07-10T08:00:00Z",
      },
      {
        id: "00000000-0000-4000-8000-000000000002",
        name: "Ahmad Fauzi, S.Pd",
        username: "guru1",
        password_hash: guruPassHash,
        role: "teacher",
        is_active: true,
        created_at: "2026-07-11T08:00:00Z",
      },
      {
        id: "00000000-0000-4000-8000-000000000003",
        name: "Siti Nurhaliza, S.Pd.I",
        username: "siti",
        password_hash: guruPassHash,
        role: "teacher",
        is_active: true,
        created_at: "2026-07-12T08:00:00Z",
      },
    ],
    groups: [
      {
        id: "10000000-0000-4000-8000-000000000001",
        name: "VII-A",
        teacher_id: "00000000-0000-4000-8000-000000000002",
        academic_year: "2026/2027",
        created_at: "2026-07-15T08:00:00Z",
      },
      {
        id: "10000000-0000-4000-8000-000000000002",
        name: "VII-B",
        teacher_id: "00000000-0000-4000-8000-000000000002",
        academic_year: "2026/2027",
        created_at: "2026-07-15T08:00:00Z",
      },
      {
        id: "10000000-0000-4000-8000-000000000003",
        name: "VIII-A",
        teacher_id: "00000000-0000-4000-8000-000000000003",
        academic_year: "2026/2027",
        created_at: "2026-07-15T08:00:00Z",
      },
    ],
    students: [
      {
        id: "20000000-0000-4000-8000-000000000001",
        nis: "2025001",
        pin_hash: demoPinHash,
        full_name: "Muhammad Zaki Pratama",
        gender: "L",
        parent_name: "Bpk. Hendra Pratama",
        group_id: "10000000-0000-4000-8000-000000000001",
        status: "active",
        created_at: "2026-07-16T08:00:00Z",
      },
      {
        id: "20000000-0000-4000-8000-000000000002",
        nis: "2025002",
        pin_hash: demoPinHash,
        full_name: "Aisyah Rahmawati",
        gender: "P",
        parent_name: "Ibu Siti Aminah",
        group_id: "10000000-0000-4000-8000-000000000001",
        status: "active",
        created_at: "2026-07-16T08:00:00Z",
      },
      {
        id: "20000000-0000-4000-8000-000000000003",
        nis: "2025003",
        pin_hash: demoPinHash,
        full_name: "Fathurrahman Al-Farizi",
        gender: "L",
        parent_name: "Bpk. Ridwan Hakim",
        group_id: "10000000-0000-4000-8000-000000000002",
        status: "active",
        created_at: "2026-07-16T08:00:00Z",
      },
      {
        id: "20000000-0000-4000-8000-000000000004",
        nis: "2025004",
        pin_hash: demoPinHash,
        full_name: "Naila Putri Azzahra",
        gender: "P",
        parent_name: "Ibu Dewi Lestari",
        group_id: "10000000-0000-4000-8000-000000000003",
        status: "active",
        created_at: "2026-07-16T08:00:00Z",
      },
    ],
    memorization_logs: [
      {
        id: "30000000-0000-4000-8000-000000000001",
        student_id: "20000000-0000-4000-8000-000000000001",
        teacher_id: "00000000-0000-4000-8000-000000000002",
        log_date: "2026-12-18",
        attendance_status: "hadir",
        punctuality_status: "tepat_waktu",
        log_type: "ziyadah",
        juz: 30,
        surah: "An-Naba'",
        ayah_start: 1,
        ayah_end: 20,
        target_met: true,
        score_fluency: 92,
        score_tajwid: 90,
        score_makhroj: 89,
        notes: "Bacaan sangat lancar, pertahankan panjang mad thabi'i.",
        created_at: "2026-12-18T09:15:00Z",
      },
      {
        id: "30000000-0000-4000-8000-000000000002",
        student_id: "20000000-0000-4000-8000-000000000001",
        teacher_id: "00000000-0000-4000-8000-000000000002",
        log_date: "2026-12-11",
        attendance_status: "hadir",
        punctuality_status: "tepat_waktu",
        log_type: "murojaah",
        juz: 30,
        surah: "An-Nazi'at",
        ayah_start: 1,
        ayah_end: 25,
        target_met: true,
        score_fluency: 90,
        score_tajwid: 88,
        score_makhroj: 90,
        notes: "Muroja'ah kuat dan tenang.",
        created_at: "2026-12-11T09:10:00Z",
      },
      {
        id: "30000000-0000-4000-8000-000000000003",
        student_id: "20000000-0000-4000-8000-000000000001",
        teacher_id: "00000000-0000-4000-8000-000000000002",
        log_date: "2026-11-27",
        attendance_status: "hadir",
        punctuality_status: "terlambat",
        log_type: "ziyadah",
        juz: 30,
        surah: "'Abasa",
        ayah_start: 1,
        ayah_end: 24,
        target_met: true,
        score_fluency: 86,
        score_tajwid: 85,
        score_makhroj: 87,
        notes: "Perlu lebih cepat menyiapkan setoran sebelum jam mulai.",
        created_at: "2026-11-27T09:20:00Z",
      },
      {
        id: "30000000-0000-4000-8000-000000000004",
        student_id: "20000000-0000-4000-8000-000000000001",
        teacher_id: "00000000-0000-4000-8000-000000000002",
        log_date: "2026-11-13",
        attendance_status: "izin",
        punctuality_status: "uzur",
        log_type: null,
        juz: null,
        surah: null,
        ayah_start: null,
        ayah_end: null,
        target_met: false,
        score_fluency: null,
        score_tajwid: null,
        score_makhroj: null,
        notes: "Izin keperluan keluarga.",
        created_at: "2026-11-13T08:40:00Z",
      },
      {
        id: "30000000-0000-4000-8000-000000000005",
        student_id: "20000000-0000-4000-8000-000000000002",
        teacher_id: "00000000-0000-4000-8000-000000000002",
        log_date: "2026-12-18",
        attendance_status: "hadir",
        punctuality_status: "tepat_waktu",
        log_type: "ziyadah",
        juz: 30,
        surah: "Al-Mulk",
        ayah_start: 1,
        ayah_end: 15,
        target_met: true,
        score_fluency: 95,
        score_tajwid: 94,
        score_makhroj: 93,
        notes: "Sangat baik, tajwid dan makhroj terjaga.",
        created_at: "2026-12-18T09:25:00Z",
      },
    ],
    certificates: [
      {
        id: "40000000-0000-4000-8000-000000000001",
        certificate_number: "CERT/AIJ/2026/0001-42",
        student_id: "20000000-0000-4000-8000-000000000001",
        title: "Sertifikat Kelulusan Tahfidz Al-Qur'an",
        achievement_type: "Lulus Juz 30",
        predicate_or_score: "Mumtaz (95)",
        issued_date: "2026-12-15",
        status: "published",
        requested_by: "00000000-0000-4000-8000-000000000002",
        approved_by: "00000000-0000-4000-8000-000000000001",
        pdf_url: null,
        created_at: "2026-12-14T10:00:00Z",
      },
      {
        id: "40000000-0000-4000-8000-000000000002",
        certificate_number: null,
        student_id: "20000000-0000-4000-8000-000000000002",
        title: "Sertifikat Kelulusan Tahfidz Al-Qur'an",
        achievement_type: "Tasmi' 1 Juz",
        predicate_or_score: "Jayyid Jiddan (91)",
        issued_date: null,
        status: "pending",
        requested_by: "00000000-0000-4000-8000-000000000002",
        approved_by: null,
        pdf_url: null,
        created_at: "2026-12-19T08:30:00Z",
      },
    ],
  };
}

const globalForDemo = globalThis as unknown as { __aijDemoStore?: DemoStore };

export function getDemoStore(): DemoStore {
  if (!globalForDemo.__aijDemoStore) {
    globalForDemo.__aijDemoStore = createInitialStore();
  }
  return globalForDemo.__aijDemoStore;
}

function hydrateRow(table: keyof DemoStore, row: Row, store: DemoStore): Row {
  const copy: Row = { ...row };
  if (table === "groups") {
    const t = store.users.find((u) => u.id === row.teacher_id) ?? null;
    copy.teacher = t
      ? { id: t.id, name: t.name, username: t.username }
      : null;
  } else if (table === "students") {
    const g = store.groups.find((gr) => gr.id === row.group_id) ?? null;
    const t = g ? store.users.find((u) => u.id === g.teacher_id) ?? null : null;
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
    const s = store.students.find((st) => st.id === row.student_id) ?? null;
    const g = s ? store.groups.find((gr) => gr.id === s.group_id) ?? null : null;
    const t = store.users.find((u) => u.id === row.teacher_id) ?? null;
    copy.student = s
      ? {
          id: s.id,
          nis: s.nis,
          full_name: s.full_name,
          group_id: s.group_id,
          group: g ? { id: g.id, name: g.name } : null,
        }
      : null;
    copy.teacher = t ? { id: t.id, name: t.name } : null;
  } else if (table === "certificates") {
    const s = store.students.find((st) => st.id === row.student_id) ?? null;
    const g = s ? store.groups.find((gr) => gr.id === s.group_id) ?? null : null;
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

function getNestedValue(obj: Row, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Row)) {
      return (acc as Row)[key];
    }
    return undefined;
  }, obj);
}

type QueryResponse = {
  data: unknown;
  error: { message: string; code?: string } | null;
  count?: number | null;
};

class DemoQueryBuilder implements PromiseLike<QueryResponse> {
  private table: keyof DemoStore;
  private mode: "select" | "insert" | "update" | "delete" = "select";
  private filters: ((row: Row) => boolean)[] = [];
  private orders: { col: string; ascending: boolean }[] = [];
  private limitVal: number | null = null;
  private singleMode = false;
  private headOnly = false;
  private wantCount = false;
  private payload: unknown = null;

  constructor(table: keyof DemoStore) {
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
    this.filters.push((row) => getNestedValue(row, col) === val);
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.filters.push((row) => vals.includes(getNestedValue(row, col)));
    return this;
  }

  gte(col: string, val: string | number) {
    this.filters.push((row) => {
      const v = getNestedValue(row, col);
      return v !== null && v !== undefined && String(v) >= String(val);
    });
    return this;
  }

  lte(col: string, val: string | number) {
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

  private execute(): QueryResponse {
    const store = getDemoStore();
    const list = store[this.table];

    if (this.mode === "insert") {
      const rows = Array.isArray(this.payload)
        ? (this.payload as Row[])
        : [this.payload as Row];

      for (const r of rows) {
        if (
          this.table === "students" &&
          list.some((existing) => existing.nis === r.nis)
        ) {
          return {
            data: null,
            error: { message: "NIS sudah terdaftar", code: "23505" },
          };
        }
        list.unshift({
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          ...r,
        });
      }
      return { data: rows, error: null };
    }

    if (this.mode === "update") {
      const updates = this.payload as Row;
      for (let i = 0; i < list.length; i++) {
        const hydrated = hydrateRow(this.table, list[i], store);
        if (this.filters.every((fn) => fn(hydrated))) {
          list[i] = { ...list[i], ...updates };
        }
      }
      return { data: null, error: null };
    }

    if (this.mode === "delete") {
      store[this.table] = list.filter((row) => {
        const hydrated = hydrateRow(this.table, row, store);
        return !this.filters.every((fn) => fn(hydrated));
      });
      return { data: null, error: null };
    }

    // SELECT
    let results = list
      .map((r) => hydrateRow(this.table, r, store))
      .filter((r) => this.filters.every((fn) => fn(r)));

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
      return { data: null, error: null, count: this.wantCount ? totalCount : null };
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
  }

  then<TResult1 = QueryResponse, TResult2 = never>(
    onfulfilled?: ((value: QueryResponse) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

export function createDemoSupabaseClient() {
  return {
    from(table: keyof DemoStore) {
      return new DemoQueryBuilder(table);
    },
    auth: {
      admin: {
        async createUser(args: { email: string }) {
          const store = getDemoStore();
          if (store.users.some((u) => u.email === args.email)) {
            return {
              data: { user: null },
              error: { message: "User already registered" },
            };
          }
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
    storage: {
      from() {
        return {
          async upload() {
            return { data: { path: "logo-smpit.jpg" }, error: null };
          },
          getPublicUrl() {
            return { data: { publicUrl: "/logo-smpit.jpg" } };
          },
        };
      },
    },
  };
}
