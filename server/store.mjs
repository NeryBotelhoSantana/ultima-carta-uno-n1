const memory = new Map();
export function createStore() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (Boolean(url) !== Boolean(key))
    throw new Error("Configure SUPABASE_URL e SUPABASE_SECRET_KEY juntas.");
  if (!url || !key) {
    if (process.env.VERCEL || process.env.NODE_ENV === "production")
      throw new Error("O banco de dados ainda não foi configurado.");
    return {
      mode: "local",
      async get(code) {
        return structuredClone(memory.get(code));
      },
      async create(row) {
        if (memory.has(row.code)) return false;
        memory.set(row.code, structuredClone(row));
        return true;
      },
      async save(row, version) {
        if (memory.get(row.code)?.version !== version) return false;
        memory.set(row.code, structuredClone(row));
        return true;
      },
    };
  }
  const headers = { apikey: key, "Content-Type": "application/json" };
  // Legacy JWT service_role keys also require Authorization; sb_secret keys do not.
  if (!key.startsWith("sb_secret_")) headers.Authorization = `Bearer ${key}`;
  async function request(path, init = {}) {
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${path}`, {
      ...init,
      headers: { ...headers, ...init.headers },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      if (res.status === 409) return null;
      console.error("Database request failed", res.status);
      throw new Error("Não foi possível acessar a sala. Tente novamente.");
    }
    return res.status === 204 ? [] : res.json();
  }
  return {
    mode: "online",
    async get(code) {
      const rows = await request(
        `rooms?code=eq.${encodeURIComponent(code)}&select=*`,
      );
      return rows?.[0];
    },
    async create(row) {
      return (
        (await request("rooms", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(row),
        })) !== null
      );
    },
    async save(row, version) {
      const result = await request(
        `rooms?code=eq.${encodeURIComponent(row.code)}&version=eq.${version}`,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(row),
        },
      );
      return result?.length === 1;
    },
  };
}
