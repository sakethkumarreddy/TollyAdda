import { useCallback, useEffect, useState } from "react";
import api, { errMsg } from "../../api.js";
import { useSession } from "../../Session.jsx";
import { Modal, Pagination, Spinner } from "../../components/ui.jsx";

// Field value <-> form string converters
const toForm = (f, v) => {
  if (f.type === "list") return (v || []).join(", ");
  if (f.type === "json") return JSON.stringify(v ?? [], null, 1);
  if (f.type === "date") return v ? String(v).slice(0, 10) : "";
  if (f.type === "checkbox") return !!v;
  return v ?? "";
};
const fromForm = (f, v) => {
  if (f.type === "list") return v.split(",").map((s) => s.trim()).filter(Boolean);
  if (f.type === "json") return v.trim() ? JSON.parse(v) : [];
  if (f.type === "number") return v === "" ? null : Number(v); // null lets admins clear optional values
  if (f.type === "date") return v || null;
  return v;
};

/**
 * Generic admin table. Pass the API endpoint, column renderers, optional form fields
 * (enables create/edit/delete) and optional per-row actions.
 */
export default function ResourcePage({ title, endpoint, columns, fields, defaults = {}, fetchOne, actions = [], searchable, noDelete, extraFilters }) {
  const { notify } = useSession();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState(null); // { id, values }
  const filterParam = extraFilters?.param;

  const load = useCallback(() => {
    const params = new URLSearchParams({ page });
    if (q) params.set("q", q);
    if (filter && filterParam) params.set(filterParam, filter);
    return api.get(`${endpoint}?${params}`).then((r) => setData(r.data)).catch((e) => { notify(errMsg(e), "err"); setData({ items: [] }); });
  }, [endpoint, page, q, filter, filterParam, notify]);

  useEffect(() => { load(); }, [load]);

  const rows = Array.isArray(data) ? data : data?.items;

  const openForm = async (row) => {
    let src = row || defaults;
    if (row && fetchOne) {
      try { src = (await api.get(`${endpoint}/${row._id}`)).data; } catch (e) { return notify(errMsg(e), "err"); }
    }
    setForm({ id: row?._id, values: Object.fromEntries(fields.map((f) => [f.key, toForm(f, src[f.key] ?? defaults[f.key])])) });
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const body = {};
      for (const f of fields) body[f.key] = fromForm(f, form.values[f.key]);
      if (form.id) await api.put(`${endpoint}/${form.id}`, body);
      else await api.post(endpoint, body);
      notify("Saved");
      setForm(null);
      load();
    } catch (err) {
      notify(err instanceof SyntaxError ? `Invalid JSON: ${err.message}` : errMsg(err), "err");
    }
  };

  const run = async (fn, confirmMsg) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    try { await fn(); load(); } catch (e) { notify(errMsg(e), "err"); }
  };

  const del = (row) => run(() => api.delete(`${endpoint}/${row._id}`), "Delete this item? This can't be undone.");

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">{title}</h1>
        {extraFilters && (
          <select className="input w-auto" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
            <option value="">{extraFilters.label}</option>
            {extraFilters.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        )}
        {searchable && <input className="input w-56" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />}
        {fields && <button className="btn" onClick={() => openForm(null)}>+ Add new</button>}
      </div>

      {!rows ? <Spinner /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
              <tr>{columns.map((c) => <th key={c.label} className="px-3 py-3">{c.label}</th>)}<th className="px-3 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row._id} style={{ "--i": Math.min(i, 15) }} className="row-in border-b border-zinc-800/60 transition-colors last:border-0 hover:bg-zinc-800/40">
                  {columns.map((c) => <td key={c.label} className="px-3 py-2.5 align-middle">{c.render ? c.render(row) : row[c.key] ?? "—"}</td>)}
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    {actions.map((a) => (a.show?.(row) ?? true) && (
                      <button key={a.label(row)} className="btn-ghost mr-1 px-2 py-1 text-xs" onClick={() => run(() => a.run(row), a.confirm?.(row))}>{a.label(row)}</button>
                    ))}
                    {fields && <button className="btn-ghost mr-1 px-2 py-1 text-xs" onClick={() => openForm(row)}>Edit</button>}
                    {fields && !noDelete && <button className="btn-ghost px-2 py-1 text-xs text-red-400" onClick={() => del(row)}>Delete</button>}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={columns.length + 1} className="py-10 text-center text-zinc-400">Nothing here yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {data?.pages > 1 && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}

      {form && (
        <Modal wide onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-3">
            <h2 className="text-lg font-semibold">{form.id ? "Edit" : "Add"} {title.toLowerCase()}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {fields.map((f) => {
                const val = form.values[f.key];
                const set = (v) => setForm({ ...form, values: { ...form.values, [f.key]: v } });
                const wide = ["textarea", "json", "list"].includes(f.type);
                return (
                  <label key={f.key} className={`block text-sm ${wide ? "sm:col-span-2" : ""}`}>
                    {f.type === "checkbox" ? (
                      <span className="flex items-center gap-2"><input type="checkbox" checked={val} onChange={(e) => set(e.target.checked)} /> {f.label}</span>
                    ) : (
                      <>
                        <span className="mb-1 block text-zinc-400">{f.label}</span>
                        {f.type === "select" ? (
                          <select className="input" value={val} onChange={(e) => set(e.target.value)}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                        ) : f.type === "textarea" || f.type === "json" ? (
                          <textarea className={`input ${f.type === "json" ? "font-mono text-xs" : ""}`} rows={f.type === "json" ? 6 : 3} value={val} onChange={(e) => set(e.target.value)} />
                        ) : (
                          <input className="input" type={f.type === "number" || f.type === "date" ? f.type : "text"} step={f.type === "number" ? "any" : undefined} required={f.required} value={val} onChange={(e) => set(e.target.value)} placeholder={f.type === "list" ? "comma, separated" : ""} />
                        )}
                      </>
                    )}
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn">Save</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
