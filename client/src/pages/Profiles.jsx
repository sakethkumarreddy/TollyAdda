import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errMsg } from "../api.js";
import { useSession } from "../Session.jsx";
import { Avatar, Modal } from "../components/ui.jsx";

const blank = { name: "", avatar: 0, isKids: false, maxAgeRating: "PG" };

export default function Profiles() {
  const { profiles, selectProfile, loadProfiles, notify, user, logout } = useSession();
  const nav = useNavigate();
  const [manage, setManage] = useState(false);
  const [form, setForm] = useState(null); // null = closed, otherwise the profile being edited/created

  const choose = (p) => {
    if (manage) return setForm({ ...p });
    selectProfile(p._id);
    nav("/");
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const body = { name: form.name, avatar: form.avatar, isKids: form.isKids, maxAgeRating: form.isKids ? form.maxAgeRating : "R" };
      if (form._id) await api.put(`/profiles/${form._id}`, body);
      else await api.post("/profiles", body);
      await loadProfiles();
      setForm(null);
    } catch (err) {
      notify(errMsg(err), "err");
    }
  };

  const remove = async () => {
    if (!confirm(`Delete profile "${form.name}" and its watchlist and history?`)) return;
    try {
      await api.delete(`/profiles/${form._id}`);
      await loadProfiles();
      setForm(null);
    } catch (err) {
      notify(errMsg(err), "err");
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <h1 className="mb-8 text-3xl font-bold">{manage ? "Manage profiles" : "Who's watching?"}</h1>
      <div className="flex flex-wrap justify-center gap-6">
        {profiles.map((p) => (
          <button key={p._id} onClick={() => choose(p)} className="group w-28 text-center">
            <div className="relative mx-auto w-fit transition group-hover:scale-105"><Avatar profile={p} size={96} />
              {manage && <span className="absolute inset-0 grid place-items-center rounded-md bg-black/60 text-xl">✎</span>}
            </div>
            <p className="mt-2 truncate text-sm text-zinc-300 group-hover:text-white">{p.name}</p>
            {p.isKids && <span className="rounded bg-sky-500 px-1.5 text-[10px] font-bold text-black">KIDS</span>}
          </button>
        ))}
        <button onClick={() => setForm({ ...blank })} className="w-28 text-center text-zinc-400 hover:text-white">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-md border-2 border-dashed border-zinc-600 text-4xl">+</div>
          <p className="mt-2 text-sm">Add profile</p>
        </button>
      </div>
      <div className="mt-10 flex gap-3">
        <button className="btn-ghost" onClick={() => setManage(!manage)}>{manage ? "Done" : "Manage profiles"}</button>
        {!user ? null : <button className="btn-ghost" onClick={() => { logout(); nav("/login"); }}>Log out</button>}
      </div>

      {form && (
        <Modal onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-4">
            <h2 className="text-lg font-semibold">{form._id ? "Edit profile" : "New profile"}</h2>
            <input className="input" placeholder="Name" value={form.name} maxLength={30} required onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 12 }, (_, i) => (
                <button type="button" key={i} onClick={() => setForm({ ...form, avatar: i })} className={`rounded-md p-0.5 ${form.avatar === i ? "ring-2 ring-white" : ""}`}>
                  <Avatar profile={{ name: form.name || "?", avatar: i }} size={36} />
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isKids} onChange={(e) => setForm({ ...form, isKids: e.target.checked, maxAgeRating: form.maxAgeRating === "R" ? "PG" : form.maxAgeRating })} /> Kids profile (age-restricted content only)</label>
            {form.isKids && (
              <label className="block text-sm">Maximum age rating
                <select className="input mt-1" value={form.maxAgeRating} onChange={(e) => setForm({ ...form, maxAgeRating: e.target.value })}>
                  {["G", "PG", "PG-13"].map((r) => <option key={r}>{r}</option>)}
                </select>
              </label>
            )}
            <div className="flex justify-between gap-2">
              {form._id ? <button type="button" onClick={remove} className="btn-ghost text-red-400">Delete</button> : <span />}
              <div className="flex gap-2"><button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn">Save</button></div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
