/* Espace membres — club de natation Opti-Plus
   Deux « moteurs » derrière la même interface :
     - DemoApi     : données fictives gardées dans ce navigateur (aucun compte requis)
     - SupabaseApi : vraie base de données, comptes et fichiers (si config.js est rempli)
   L'interface (plus bas) ne sait pas lequel est utilisé. */

(async function () {
  "use strict";

  const CFG = window.OP_CONFIG || {};
  const LIVE = Boolean(CFG.supabaseUrl && CFG.supabaseKey);
  const $app = document.getElementById("app");

  /* ================================================================ Outils */

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, "<br>");
  const uid = () => Math.random().toString(36).slice(2, 10);
  const initials = (n) => String(n || "?").split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const taille = (b) => (!b ? "" : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} Ko` : `${(b / 1048576).toFixed(1).replace(".", ",")} Mo`);
  const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juill.", "août", "sept.", "oct.", "nov.", "déc."];
  function quand(iso) {
    const d = new Date(iso), now = new Date(), diff = (now - d) / 60000;
    if (diff < 1) return "à l'instant";
    if (diff < 60) return `il y a ${Math.round(diff)} min`;
    if (diff < 60 * 24 && d.getDate() === now.getDate()) return `aujourd'hui, ${d.toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" })}`;
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return `hier, ${d.toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" })}`;
    return `${d.getDate()} ${MOIS[d.getMonth()]}${d.getFullYear() !== now.getFullYear() ? " " + d.getFullYear() : ""}`;
  }
  const jour = (iso) => { const d = new Date(iso); return d.toLocaleDateString("fr-CA", { weekday: "long", day: "numeric", month: "long" }); };
  const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "canal";

  const ICON = {
    megaphone: '<path d="M3 10v4h3l8 5V5L6 10H3Z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
    hash: '<path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    clip: '<path d="m21 11-8.6 8.6a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7L10 17.4a1.7 1.7 0 0 1-2.4-2.4l8-8"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    star: '<path d="m12 2 3 7 7 .6-5.3 4.6 1.6 7.1L12 17.5 5.7 21.3l1.6-7.1L2 9.6 9 9Z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    folderplus: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M12 10v6M9 13h6"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    move: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 13h6M13 10.5l2.5 2.5-2.5 2.5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 15V3M7 8l5-5 5 5M4 21h16"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    sheet: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8M12 11v8"/>',
  };
  const ic = (n, cls = "i") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

  function toast(msg, kind = "") {
    const t = document.createElement("div");
    t.className = `toast ${kind}`; t.innerHTML = msg;
    document.getElementById("toasts").appendChild(t);
    setTimeout(() => t.classList.add("out"), 4200);
    setTimeout(() => t.remove(), 4700);
  }

  function lireFichier(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  }

  /* ================================================================ Moteur DÉMO */

  function DemoApi() {
    const KEY = "op-membres-demo-v2";
    let mem = null;
    const now = Date.now();
    const iso = (jours, minutes = 0) => new Date(now + jours * 864e5 + minutes * 6e4 - 3 * 36e5).toISOString();

    function seed() {
      const s = JSON.parse(JSON.stringify(window.DEMO_SEED));
      s.announcements.forEach((a) => { a.date = iso(a.jours); delete a.jours; });
      s.messages.forEach((m) => { m.date = iso(m.jours, m.minutes); delete m.jours; delete m.minutes; });
      (s.dossiers ||= []).forEach((d) => { d.date = iso(d.jours); delete d.jours; });
      (s.fichiers ||= []).forEach((f) => { f.date = iso(f.jours); delete f.jours; });
      s.reads = {}; s.invitations = []; s.current = null;
      return s;
    }
    function load() {
      if (mem) return mem;
      try { mem = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { mem = seed(); }
      return mem;
    }
    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(mem)); }
      catch { toast("La mémoire de démonstration de ce navigateur est pleine : les derniers changements ne survivront pas à un rechargement.", "err"); }
    }
    const db = load();
    const me = () => db.users.find((u) => u.id === db.current) || null;
    const access = (c, u) => u && (u.admin || c.tous || c.membres.includes(u.id));
    const listeners = [];
    const emit = () => listeners.forEach((f) => f());

    return {
      mode: "demo",
      async session() { return me(); },
      demoUsers: () => db.users,
      async signInDemo(id) { db.current = id; save(); return me(); },
      async signIn(courriel) {
        const u = db.users.find((x) => x.courriel.toLowerCase() === courriel.trim().toLowerCase());
        if (!u) throw new Error("Cette adresse n'a pas été invitée par le club.");
        db.current = u.id; save(); return { direct: true };
      },
      async signOut() { db.current = null; save(); },
      reset() { localStorage.removeItem(KEY); location.reload(); },

      async annuaire() { return Object.fromEntries(db.users.map((u) => [u.id, u])); },
      async listUsers() { return db.users.map((u) => ({ ...u, canaux: db.channels.filter((c) => c.membres.includes(u.id)).map((c) => c.id) })); },
      async listInvitations() { return db.invitations; },
      async invite(inv) {
        const courriel = inv.courriel.trim().toLowerCase();
        if (db.users.some((u) => u.courriel === courriel)) throw new Error("Cette personne a déjà un compte.");
        // En démo, l'invitation est « acceptée » tout de suite pour qu'on puisse essayer le compte.
        const u = { id: "u" + uid(), nom: inv.nom, courriel, role: inv.role, admin: inv.admin, prefs: { courriel: true, push: false } };
        db.users.push(u);
        inv.canaux.forEach((cid) => { const c = db.channels.find((x) => x.id === cid); if (c && !c.membres.includes(u.id)) c.membres.push(u.id); });
        save(); return { simule: true };
      },
      async cancelInvitation() {},
      async updateUser(id, patch) {
        const u = db.users.find((x) => x.id === id); if (!u) return;
        if ("pref_courriel" in patch) u.prefs.courriel = patch.pref_courriel;
        if ("pref_push" in patch) u.prefs.push = patch.pref_push;
        ["nom", "role", "admin"].forEach((k) => { if (k in patch) u[k] = patch[k]; });
        save();
      },
      async removeUser(id) {
        db.users = db.users.filter((u) => u.id !== id);
        db.channels.forEach((c) => (c.membres = c.membres.filter((m) => m !== id)));
        save();
      },

      async listChannels() { const u = me(); return db.channels.filter((c) => access(c, u)); },
      async allChannels() { return db.channels; },
      async createChannel({ nom, description, tous }) {
        let id = slug(nom); while (db.channels.some((c) => c.id === id)) id += "-2";
        db.channels.push({ id, nom, description, tous, membres: tous ? [] : [db.current] }); save(); return id;
      },
      async deleteChannel(id) {
        db.channels = db.channels.filter((c) => c.id !== id); db.messages = db.messages.filter((m) => m.canal !== id);
        db.dossiers = db.dossiers.filter((d) => d.canal !== id); db.fichiers = db.fichiers.filter((f) => f.canal !== id); save();
      },

      // ----- Explorateur de fichiers
      async listFolders(cid) { return db.dossiers.filter((d) => d.canal === cid).map((d) => ({ ...d })); },
      async listFiles(cid) { return db.fichiers.filter((f) => f.canal === cid).map((f) => ({ ...f })); },
      async createFolder(cid, parent, nom) {
        db.dossiers.push({ id: "d" + uid(), canal: cid, parent, nom, auteur: db.current, date: new Date().toISOString() }); save(); emit();
      },
      async renameFolder(id, nom) { const d = db.dossiers.find((x) => x.id === id); if (d) d.nom = nom; save(); emit(); },
      async moveFolder(id, parent) {
        let p = parent;
        while (p) { if (p === id) throw new Error("Un dossier ne peut pas être placé dans lui-même."); p = (db.dossiers.find((x) => x.id === p) || {}).parent; }
        const d = db.dossiers.find((x) => x.id === id); if (d) d.parent = parent; save(); emit();
      },
      async deleteFolder(id) {
        if (db.dossiers.some((d) => d.parent === id) || db.fichiers.some((f) => f.dossier === id)) throw new Error("Le dossier doit être vide pour être supprimé.");
        db.dossiers = db.dossiers.filter((d) => d.id !== id); save(); emit();
      },
      async uploadFile(cid, dossier, file) {
        const f = await this._fichier(file);
        db.fichiers.push({ id: "f" + uid(), canal: cid, dossier, auteur: db.current, date: new Date().toISOString(), ...f }); save(); emit();
      },
      async renameFile(id, nom) { const f = db.fichiers.find((x) => x.id === id); if (f) f.nom = nom; save(); emit(); },
      async moveFile(id, dossier) { const f = db.fichiers.find((x) => x.id === id); if (f) f.dossier = dossier; save(); emit(); },
      async deleteFile(id) { db.fichiers = db.fichiers.filter((f) => f.id !== id); save(); emit(); },
      async setMembership(cid, userId, on) {
        const c = db.channels.find((x) => x.id === cid); if (!c) return;
        c.membres = c.membres.filter((m) => m !== userId); if (on) c.membres.push(userId); save();
      },

      async listMessages(cid) {
        return db.messages.filter((m) => m.canal === cid).sort((a, b) => a.date.localeCompare(b.date))
          .map((m) => ({ id: m.id, auteur: m.auteur, texte: m.texte, date: m.date, fichier: m.fichier || null }));
      },
      async postMessage(cid, texte, file) {
        const m = { id: "m" + uid(), canal: cid, auteur: db.current, texte, date: new Date().toISOString() };
        if (file) m.fichier = await this._fichier(file);
        db.messages.push(m); save(); emit();
      },
      async deleteMessage(id) { db.messages = db.messages.filter((m) => m.id !== id); save(); },

      async listAnnouncements() {
        return [...db.announcements].sort((a, b) => b.date.localeCompare(a.date))
          .map((a) => ({ id: a.id, auteur: a.auteur, titre: a.titre, texte: a.texte, important: a.important, date: a.date, fichier: a.fichier || null }));
      },
      async postAnnouncement({ titre, texte, important, file }) {
        const a = { id: "a" + uid(), auteur: db.current, titre, texte, important, date: new Date().toISOString() };
        if (file) a.fichier = await this._fichier(file);
        db.announcements.push(a); save(); emit();
      },
      async deleteAnnouncement(id) { db.announcements = db.announcements.filter((a) => a.id !== id); save(); },

      async _fichier(file) {
        const f = { nom: file.name, taille: file.size };
        if (file.size <= 1.5 * 1048576) f.data = await lireFichier(file);
        else toast("En démo, seuls les fichiers de moins de 1,5 Mo sont gardés en entier. Le vrai site accepte jusqu'à 25 Mo.");
        return f;
      },
      async fileUrl(f) {
        if (f.data) return f.data;
        const txt = `Fichier de démonstration : ${f.nom}\n\nDans le vrai site, le document original serait téléchargé ici.`;
        return URL.createObjectURL(new Blob([txt], { type: "text/plain" }));
      },

      async unread() {
        const u = me(); if (!u) return {};
        const r = db.reads[u.id] || {}, out = {};
        db.messages.forEach((m) => { if (m.auteur !== u.id && m.date > (r[m.canal] || "")) out[m.canal] = (out[m.canal] || 0) + 1; });
        db.announcements.forEach((a) => { if (a.auteur !== u.id && a.date > (r.annonces || "")) out.annonces = (out.annonces || 0) + 1; });
        return out;
      },
      async markRead(cle) { (db.reads[db.current] ||= {})[cle] = new Date().toISOString(); save(); },
      async emailRecipients() { return db.users.filter((u) => u.prefs.courriel).map((u) => u.courriel); },
      subscribe(f) {
        listeners.push(f);
        addEventListener("storage", (e) => { if (e.key === KEY) { mem = null; Object.assign(db, load()); f(); } });
      },
    };
  }

  /* ================================================================ Moteur SUPABASE */

  async function SupabaseApi() {
    await new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.76.0/dist/umd/supabase.js";
      s.onload = res; s.onerror = () => rej(new Error("Impossible de charger Supabase (connexion Internet?)."));
      document.head.appendChild(s);
    });
    const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, detectSessionInUrl: true } });
    const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
    let profil = null;
    const redirect = location.origin + location.pathname;

    async function upload(prefix, file) {
      const path = `${prefix}/${uid()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
      ok(await sb.storage.from("fichiers").upload(path, file));
      return { fichier_path: path, fichier_nom: file.name, fichier_taille: file.size };
    }
    const fich = (r) => (r.fichier_path ? { path: r.fichier_path, nom: r.fichier_nom, taille: r.fichier_taille } : null);

    return {
      mode: "live",
      async session() {
        const { data } = await sb.auth.getSession();
        if (!data.session) return (profil = null);
        const p = ok(await sb.from("profiles").select("*").eq("id", data.session.user.id).maybeSingle());
        if (!p) return (profil = null);
        return (profil = { ...p, prefs: { courriel: p.pref_courriel, push: p.pref_push } });
      },
      async signIn(courriel) {
        const { error } = await sb.auth.signInWithOtp({ email: courriel.trim(), options: { emailRedirectTo: redirect } });
        if (error) {
          if (/database error|saving new user/i.test(error.message)) throw new Error("Cette adresse n'a pas été invitée par le club.");
          if (/rate limit|too many/i.test(error.message)) throw new Error("Trop de demandes de connexion. Réessayez dans quelques minutes.");
          throw new Error(error.message);
        }
        return { lien: true };
      },
      async signOut() { await sb.auth.signOut(); profil = null; },

      async annuaire() { return Object.fromEntries(ok(await sb.rpc("annuaire")).map((u) => [u.id, u])); },
      async listUsers() {
        const users = ok(await sb.from("profiles").select("*").order("nom"));
        const mem = ok(await sb.from("channel_members").select("*"));
        return users.map((u) => ({ ...u, prefs: { courriel: u.pref_courriel, push: u.pref_push }, canaux: mem.filter((m) => m.user_id === u.id).map((m) => m.channel_id) }));
      },
      async listInvitations() { return ok(await sb.from("invitations").select("*").order("created_at", { ascending: false })); },
      async invite(inv) {
        const courriel = inv.courriel.trim().toLowerCase();
        ok(await sb.from("invitations").upsert({ courriel, nom: inv.nom, role: inv.role, admin: inv.admin, canaux: inv.canaux }));
        // Envoie le lien de connexion à la personne invitée. Son compte est créé au premier clic.
        const { error } = await sb.auth.signInWithOtp({ email: courriel, options: { emailRedirectTo: redirect } });
        if (error) return { envoiEchoue: error.message };
        return { envoye: true };
      },
      async cancelInvitation(courriel) { ok(await sb.from("invitations").delete().eq("courriel", courriel)); },
      async updateUser(id, patch) { ok(await sb.from("profiles").update(patch).eq("id", id)); },
      async removeUser(id) { ok(await sb.from("profiles").delete().eq("id", id)); },

      async listChannels() { return ok(await sb.from("channels").select("*").order("created_at")); },
      async allChannels() { return this.listChannels(); },
      async createChannel({ nom, description, tous }) {
        const id = `${slug(nom)}-${uid().slice(0, 4)}`;
        ok(await sb.from("channels").insert({ id, nom, description, tous }));
        if (!tous) ok(await sb.from("channel_members").insert({ channel_id: id, user_id: profil.id }));
        return id;
      },
      async deleteChannel(id) { ok(await sb.from("channels").delete().eq("id", id)); },

      // ----- Explorateur de fichiers
      async listFolders(cid) {
        return ok(await sb.from("dossiers").select("*").eq("channel_id", cid))
          .map((d) => ({ id: d.id, parent: d.parent_id, nom: d.nom, auteur: d.created_by, date: d.created_at }));
      },
      async listFiles(cid) {
        return ok(await sb.from("fichiers").select("*").eq("channel_id", cid))
          .map((f) => ({ id: f.id, dossier: f.dossier_id, nom: f.nom, taille: f.taille, path: f.path, auteur: f.auteur, date: f.created_at }));
      },
      async createFolder(cid, parent, nom) { ok(await sb.from("dossiers").insert({ channel_id: cid, parent_id: parent, nom, created_by: profil.id })); },
      async renameFolder(id, nom) { this._un(await sb.from("dossiers").update({ nom }).eq("id", id).select()); },
      async moveFolder(id, parent) { this._un(await sb.from("dossiers").update({ parent_id: parent }).eq("id", id).select()); },
      async deleteFolder(id) {
        const { error } = await sb.from("dossiers").delete().eq("id", id);
        if (error) throw new Error(/foreign key|violates/i.test(error.message) ? "Le dossier doit être vide pour être supprimé." : error.message);
      },
      async uploadFile(cid, dossier, file) {
        const path = `canal/${cid}/fichiers/${uid()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
        ok(await sb.storage.from("fichiers").upload(path, file));
        const { error } = await sb.from("fichiers").insert({ channel_id: cid, dossier_id: dossier, nom: file.name, path, taille: file.size, auteur: profil.id });
        if (error) { await sb.storage.from("fichiers").remove([path]); throw new Error(error.message); }
      },
      async renameFile(id, nom) { this._un(await sb.from("fichiers").update({ nom }).eq("id", id).select()); },
      async moveFile(id, dossier) { this._un(await sb.from("fichiers").update({ dossier_id: dossier }).eq("id", id).select()); },
      async deleteFile(id) {
        const rows = this._un(await sb.from("fichiers").delete().eq("id", id).select());
        if (rows[0] && rows[0].path) await sb.storage.from("fichiers").remove([rows[0].path]);
      },
      // Une modification refusée par les règles ne renvoie aucune ligne (sans erreur) : on la signale.
      _un({ data, error }) {
        if (error) throw new Error(error.message);
        if (!data || !data.length) throw new Error("Vous ne pouvez modifier que ce que vous avez ajouté.");
        return data;
      },
      async setMembership(cid, userId, on) {
        if (on) ok(await sb.from("channel_members").upsert({ channel_id: cid, user_id: userId }));
        else ok(await sb.from("channel_members").delete().eq("channel_id", cid).eq("user_id", userId));
      },

      async listMessages(cid) {
        const rows = ok(await sb.from("messages").select("*").eq("channel_id", cid).order("created_at").limit(500));
        return rows.map((m) => ({ id: m.id, auteur: m.auteur, texte: m.texte, date: m.created_at, fichier: fich(m) }));
      },
      async postMessage(cid, texte, file) {
        const row = { channel_id: cid, texte, auteur: profil.id };
        if (file) Object.assign(row, await upload(`canal/${cid}`, file));
        ok(await sb.from("messages").insert(row));
      },
      async deleteMessage(id) { ok(await sb.from("messages").delete().eq("id", id)); },

      async listAnnouncements() {
        const rows = ok(await sb.from("announcements").select("*").order("created_at", { ascending: false }).limit(200));
        return rows.map((a) => ({ id: a.id, auteur: a.auteur, titre: a.titre, texte: a.texte, important: a.important, date: a.created_at, fichier: fich(a) }));
      },
      async postAnnouncement({ titre, texte, important, file }) {
        const row = { titre, texte, important, auteur: profil.id };
        if (file) Object.assign(row, await upload("annonces", file));
        ok(await sb.from("announcements").insert(row));
      },
      async deleteAnnouncement(id) { ok(await sb.from("announcements").delete().eq("id", id)); },

      async fileUrl(f) {
        const d = ok(await sb.storage.from("fichiers").createSignedUrl(f.path, 3600, { download: f.nom }));
        return d.signedUrl;
      },
      async unread() { return Object.fromEntries(ok(await sb.rpc("non_lus")).filter((r) => r.n > 0).map((r) => [r.cle, Number(r.n)])); },
      async markRead(cle) { await sb.from("reads").upsert({ user_id: profil.id, cle, last_read: new Date().toISOString() }); },
      async emailRecipients() { return ok(await sb.rpc("courriels_annonces")); },
      subscribe(f) {
        sb.channel("op-live")
          .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, f)
          .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, f)
          .on("postgres_changes", { event: "*", schema: "public", table: "dossiers" }, f)
          .on("postgres_changes", { event: "*", schema: "public", table: "fichiers" }, f)
          .subscribe();
        sb.auth.onAuthStateChange((evt) => { if (evt === "SIGNED_IN" || evt === "SIGNED_OUT") f("auth"); });
      },
    };
  }

  /* ================================================================ Interface */

  let api;
  try { api = LIVE ? await SupabaseApi() : DemoApi(); }
  catch (e) { $app.innerHTML = `<div class="m-login"><div class="m-login-card"><h1>Oups</h1><p>${esc(e.message)}</p></div></div>`; return; }

  const state = { me: null, channels: [], people: {}, unread: {}, route: "annonces", tab: "messages" };
  const isAdmin = () => Boolean(state.me && state.me.admin);
  const nomDe = (id) => (state.people[id] ? state.people[id].nom : "Ancien membre");

  function demoBar() {
    if (api.mode !== "demo") return "";
    const opts = api.demoUsers().map((u) => `<option value="${u.id}"${state.me && u.id === state.me.id ? " selected" : ""}>${esc(u.nom)} · ${esc(u.role)}${u.admin ? " (admin)" : ""}</option>`).join("");
    return `<div class="demo-bar">
      <strong>Mode démo</strong><span class="demo-hide">Données fictives, rien n'est envoyé.</span>
      ${state.me ? `<label>Voir en tant que <select id="demo-user">${opts}</select></label>` : ""}
      <button class="demo-reset" id="demo-reset" type="button">Réinitialiser</button>
    </div>`;
  }

  /* ---------- Connexion ---------- */

  function renderLogin(msg = "") {
    const demoList = api.mode === "demo" ? `
      <div class="m-or"><span>ou, pour la démonstration</span></div>
      <div class="demo-accounts">
        ${api.demoUsers().map((u) => `<button class="demo-account" data-demo="${u.id}" type="button">
          <span class="avatar">${initials(u.nom)}</span><span><strong>${esc(u.nom)}</strong><small>${esc(u.role)}${u.admin ? " · administratrice" : ""}</small></span></button>`).join("")}
      </div>` : "";
    $app.innerHTML = `${demoBar()}
      <main class="m-login">
        <div class="m-login-card">
          <a href="../index.html" class="m-login-logo"><img src="../static/image-removebg-preview.png" alt="Club de natation Opti-Plus"></a>
          <p class="kicker">Club de natation Opti-Plus</p>
          <h1>Espace membres</h1>
          <p class="m-muted">Entrez l'adresse courriel que vous avez donnée au club. Vous recevrez un lien pour vous connecter, sans mot de passe.</p>
          <form id="login-form" class="m-login-form">
            <div class="field"><label for="login-mail">Courriel</label><input id="login-mail" type="email" autocomplete="email" required placeholder="vous@exemple.com"></div>
            <button class="btn" type="submit">Recevoir mon lien ${ic("send")}</button>
          </form>
          ${msg ? `<p class="m-note">${msg}</p>` : ""}
          ${demoList}
          <p class="m-small">Pas encore invité? Écrivez au club à <a href="mailto:administration@natationop.com">administration@natationop.com</a>.</p>
        </div>
      </main>`;
    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector("button"); btn.disabled = true;
      try {
        const r = await api.signIn(document.getElementById("login-mail").value);
        if (r.direct) return boot();
        renderLogin(`${ic("mail")} Un lien de connexion a été envoyé. Ouvrez votre boîte courriel sur cet appareil et cliquez sur le lien.`);
      } catch (err) { btn.disabled = false; renderLogin(`<span class="m-error">${esc(err.message)}</span>`); }
    });
    $app.querySelectorAll("[data-demo]").forEach((b) => b.addEventListener("click", async () => { await api.signInDemo(b.dataset.demo); boot(); }));
    wireDemoBar();
  }

  function wireDemoBar() {
    const sel = document.getElementById("demo-user");
    if (sel) sel.addEventListener("change", async () => { await api.signInDemo(sel.value); state.route = "annonces"; boot(); });
    const r = document.getElementById("demo-reset");
    if (r) r.addEventListener("click", () => { if (confirm("Remettre la démo à zéro? Les messages ajoutés seront effacés.")) api.reset(); });
  }

  /* ---------- Coquille ---------- */

  function navItem(route, icon, label, badge, extra = "") {
    const active = state.route === route ? ' aria-current="page"' : "";
    return `<a href="#${route}" class="m-nav-item"${active}>${ic(icon)}<span>${esc(label)}</span>${extra}${badge ? `<span class="m-badge">${badge}</span>` : ""}</a>`;
  }

  async function renderShell() {
    const chans = state.channels.map((c) => navItem(`canal/${c.id}`, c.tous ? "hash" : "lock", c.nom, state.unread[c.id])).join("");
    $app.innerHTML = `${demoBar()}
      <header class="m-top">
        <a href="../index.html" class="m-brand"><img src="../static/image-removebg-preview.png" alt=""><span>Espace membres</span></a>
        <a href="#profil" class="m-me" title="Mon profil"><span class="avatar">${initials(state.me.nom)}</span><span class="m-me-name">${esc(state.me.nom)}</span></a>
      </header>
      <div class="rope" aria-hidden="true"></div>
      <div class="m-layout">
        <nav class="m-side" aria-label="Espace membres">
          ${navItem("annonces", "megaphone", "Annonces", state.unread.annonces)}
          <p class="m-side-label">Canaux</p>
          ${chans || '<p class="m-side-empty">Aucun canal</p>'}
          <p class="m-side-label">Compte</p>
          ${isAdmin() ? navItem("admin", "gear", "Administration", 0) : ""}
          ${navItem("profil", "user", "Mon profil", 0)}
        </nav>
        <main class="m-main" id="main"></main>
      </div>`;
    wireDemoBar();
  }

  /* ---------- Annonces ---------- */

  function fileChip(f, ref) {
    if (!f) return "";
    return `<button type="button" class="m-file" data-file="${esc(ref)}">${ic("file")}<span><strong>${esc(f.nom)}</strong><small>${taille(f.taille)}</small></span></button>`;
  }

  async function viewAnnonces(main) {
    const items = await api.listAnnouncements();
    const fileMap = {};
    const compose = isAdmin() ? `
      <form class="m-card m-compose" id="ann-form">
        <h2 class="m-h2">${ic("megaphone")} Nouvelle annonce</h2>
        <div class="field"><label for="ann-titre">Titre</label><input id="ann-titre" required maxlength="120" placeholder="Ex. Entraînement annulé ce soir"></div>
        <div class="field"><label for="ann-texte">Message</label><textarea id="ann-texte" required rows="4"></textarea></div>
        <div class="m-compose-foot">
          <label class="m-check"><input type="checkbox" id="ann-imp"> <span><strong>Important</strong> · prévenir aussi par courriel</span></label>
          <label class="m-attach">${ic("clip")}<span id="ann-file-name">Joindre un fichier</span><input type="file" id="ann-file" hidden></label>
          <button class="btn" type="submit">Publier ${ic("send")}</button>
        </div>
      </form>` : "";
    main.innerHTML = `
      <div class="m-head"><div><p class="kicker">Du conseil d'administration</p><h1 class="m-h1">Annonces</h1></div></div>
      ${compose}
      <div class="m-feed">
        ${items.length ? items.map((a) => { fileMap[a.id] = a.fichier; return `
          <article class="m-card m-ann${a.important ? " is-important" : ""}">
            ${a.important ? `<span class="m-flag">${ic("star")} Important</span>` : ""}
            <h2>${esc(a.titre)}</h2>
            <p class="m-meta">${esc(nomDe(a.auteur))} · ${quand(a.date)}</p>
            <div class="m-body">${linkify(a.texte)}</div>
            ${fileChip(a.fichier, a.id)}
            ${isAdmin() ? `<button class="m-del" data-del-ann="${a.id}" title="Supprimer">${ic("trash")}</button>` : ""}
          </article>`; }).join("") : `<p class="m-empty">Aucune annonce pour le moment.</p>`}
      </div>`;
    wireFiles(main, fileMap);
    main.querySelectorAll("[data-del-ann]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Supprimer cette annonce?")) return;
      await api.deleteAnnouncement(b.dataset.delAnn); route();
    }));
    const f = document.getElementById("ann-form");
    if (f) {
      const fileIn = document.getElementById("ann-file");
      fileIn.addEventListener("change", () => (document.getElementById("ann-file-name").textContent = fileIn.files[0] ? fileIn.files[0].name : "Joindre un fichier"));
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = f.querySelector("button[type=submit]"); btn.disabled = true;
        const titre = document.getElementById("ann-titre").value.trim(), texte = document.getElementById("ann-texte").value.trim();
        const important = document.getElementById("ann-imp").checked;
        try {
          await api.postAnnouncement({ titre, texte, important, file: fileIn.files[0] });
          await api.markRead("annonces");
          toast(`${ic("check")} Annonce publiée. Tous les membres la voient dans l'espace membres.`, "ok");
          if (important) await courrielModal(titre, texte);
          route();
        } catch (err) { btn.disabled = false; toast(esc(err.message), "err"); }
      });
    }
    await api.markRead("annonces"); state.unread.annonces = 0; refreshBadges();
  }

  // Annonce importante : courriel à tous ceux qui l'ont demandé (Cci, depuis le logiciel de courriel de l'admin).
  async function courrielModal(titre, texte) {
    const dest = await api.emailRecipients();
    const lien = location.origin + location.pathname;
    const corps = `${texte}\n\n—\nAnnonce publiée dans l'espace membres du club de natation Opti-Plus : ${lien}`;
    const mailto = `mailto:?bcc=${encodeURIComponent(dest.join(","))}&subject=${encodeURIComponent("[Opti-Plus] " + titre)}&body=${encodeURIComponent(corps)}`;
    if (api.mode === "demo" && "Notification" in window && Notification.permission === "granted") {
      try { new Notification("Opti-Plus : " + titre, { body: texte.slice(0, 140), icon: "../static/petitlogo.png" }); } catch {}
    }
    return new Promise((res) => {
      const d = document.createElement("div");
      d.className = "m-modal";
      d.innerHTML = `<div class="m-modal-box" role="dialog" aria-modal="true" aria-labelledby="mm-t">
        <h2 id="mm-t">${ic("mail")} Prévenir par courriel</h2>
        <p><strong>${dest.length}</strong> membres ont demandé à recevoir les annonces importantes par courriel.</p>
        <p class="m-muted">Le bouton ouvre votre logiciel de courriel avec le message prêt et les adresses en copie cachée (Cci). Vous n'avez qu'à l'envoyer.${api.mode === "demo" ? " <em>En démo, les adresses sont fictives.</em>" : ""}</p>
        <div class="m-modal-actions">
          <a class="btn" href="${esc(mailto)}" id="mm-go">Ouvrir le courriel ${ic("send")}</a>
          <button class="m-link" type="button" id="mm-skip">Pas maintenant</button>
        </div></div>`;
      document.body.appendChild(d);
      const close = () => { d.remove(); res(); };
      d.querySelector("#mm-skip").addEventListener("click", close);
      d.querySelector("#mm-go").addEventListener("click", () => setTimeout(close, 300));
      d.addEventListener("click", (e) => { if (e.target === d) close(); });
    });
  }

  function wireFiles(root, map) {
    root.querySelectorAll("[data-file]").forEach((b) => b.addEventListener("click", async () => {
      const f = map[b.dataset.file]; if (!f) return;
      try {
        const url = await api.fileUrl(f);
        const a = document.createElement("a"); a.href = url; a.download = f.nom; a.target = "_blank"; a.rel = "noopener";
        document.body.appendChild(a); a.click(); a.remove();
      } catch (err) { toast(esc(err.message), "err"); }
    }));
  }

  /* ---------- Canaux ---------- */

  async function viewCanal(main, cid) {
    const c = state.channels.find((x) => x.id === cid);
    if (!c) { main.innerHTML = `<p class="m-empty">Ce canal n'existe pas ou vous n'y avez pas accès.</p>`; return; }
    const [msgs, dossiers, fichiers] = await Promise.all([api.listMessages(cid), api.listFolders(cid), api.listFiles(cid)]);
    const fileMap = {}; msgs.forEach((m) => (fileMap[m.id] = m.fichier));
    const files = msgs.filter((m) => m.fichier).reverse();
    let lastDay = "";
    const thread = msgs.map((m) => {
      const d = new Date(m.date).toDateString(), sep = d !== lastDay ? `<div class="m-day"><span>${jour(m.date)}</span></div>` : ""; lastDay = d;
      const mine = state.me && m.auteur === state.me.id;
      return `${sep}<div class="m-msg${mine ? " is-mine" : ""}">
        <span class="avatar">${initials(nomDe(m.auteur))}</span>
        <div class="m-bubble">
          <p class="m-meta"><strong>${esc(nomDe(m.auteur))}</strong> · ${new Date(m.date).toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" })}</p>
          ${m.texte ? `<div class="m-body">${linkify(m.texte)}</div>` : ""}
          ${fileChip(m.fichier, m.id)}
          ${mine || isAdmin() ? `<button class="m-del" data-del-msg="${m.id}" title="Supprimer">${ic("trash")}</button>` : ""}
        </div></div>`;
    }).join("");
    main.innerHTML = `
      <div class="m-head">
        <div><p class="kicker">${c.tous ? "Canal ouvert à tous les membres" : "Canal privé"}</p><h1 class="m-h1">${esc(c.nom)}</h1><p class="m-muted">${esc(c.description)}</p></div>
        <div class="m-tabs" role="tablist">
          <button role="tab" aria-selected="${state.tab === "messages"}" data-tab="messages">Messages</button>
          <button role="tab" aria-selected="${state.tab === "fichiers"}" data-tab="fichiers">Fichiers <span class="m-count">${fichiers.length + files.length}</span></button>
        </div>
      </div>
      ${state.tab === "messages" ? `
        <div class="m-card m-thread" id="thread">${thread || '<p class="m-empty">Aucun message. Lancez la conversation!</p>'}</div>
        <form class="m-card m-composer" id="msg-form">
          <label class="m-attach" title="Joindre un fichier" aria-label="Joindre un fichier">${ic("clip")}<input type="file" id="msg-file" hidden></label>
          <div class="m-composer-input">
            <span class="m-file-pending" id="msg-file-name" hidden></span>
            <textarea id="msg-text" rows="1" placeholder="Écrire dans ${esc(c.nom)}…" aria-label="Message"></textarea>
          </div>
          <button class="m-send" type="submit" aria-label="Envoyer">${ic("send")}</button>
        </form>` : `<div class="m-card m-explorer" id="explorer"></div>`}`;
    wireFiles(main, fileMap);
    main.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { state.tab = b.dataset.tab; route(); }));
    main.querySelectorAll("[data-del-msg]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Supprimer ce message?")) return; await api.deleteMessage(b.dataset.delMsg); route();
    }));
    if (state.tab === "fichiers") explorer(document.getElementById("explorer"), c, dossiers, fichiers, files);
    const th = document.getElementById("thread"); if (th) th.scrollTop = th.scrollHeight;
    const form = document.getElementById("msg-form");
    if (form) {
      const ta = document.getElementById("msg-text"), fileIn = document.getElementById("msg-file"), fname = document.getElementById("msg-file-name");
      ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 160) + "px"; });
      ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
      fileIn.addEventListener("change", () => { fname.hidden = !fileIn.files[0]; fname.textContent = fileIn.files[0] ? `${fileIn.files[0].name} (${taille(fileIn.files[0].size)})` : ""; });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const texte = ta.value.trim(), file = fileIn.files[0];
        if (!texte && !file) return;
        form.querySelector(".m-send").disabled = true;
        try { await api.postMessage(cid, texte, file); await api.markRead(cid); route(); }
        catch (err) { form.querySelector(".m-send").disabled = false; toast(esc(err.message), "err"); }
      });
      ta.focus();
    }
    await api.markRead(cid); state.unread[cid] = 0; refreshBadges();
  }

  /* ---------- Explorateur de fichiers ---------- */

  const PJ = "__pj"; // dossier virtuel : pièces jointes des messages
  state.dossier = {};
  const extIcon = (nom) => {
    const e = (nom.split(".").pop() || "").toLowerCase();
    if (["jpg", "jpeg", "png", "gif", "webp", "heic"].includes(e)) return "image";
    if (["xls", "xlsx", "csv", "ods"].includes(e)) return "sheet";
    return "file";
  };
  const dateCourte = (iso) => { const d = new Date(iso); return `${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`; };

  function explorer(box, canal, dossiers, fichiers, pieces) {
    const cid = canal.id;
    let cur = state.dossier[cid] ?? null;
    if (cur && cur !== PJ && !dossiers.some((d) => d.id === cur)) cur = state.dossier[cid] = null;
    const byId = Object.fromEntries(dossiers.map((d) => [d.id, d]));
    const chemin = (id) => { const out = []; while (id && byId[id]) { out.unshift(byId[id]); id = byId[id].parent; } return out; };
    const peut = (x) => isAdmin() || (state.me && x.auteur === state.me.id);
    const tri = (a, b) => a.nom.localeCompare(b.nom, "fr", { numeric: true, sensitivity: "base" });
    const contenu = (id) => dossiers.filter((d) => d.parent === id).length + fichiers.filter((f) => f.dossier === id).length;
    const nomCourant = cur === PJ ? "Pièces jointes des messages" : cur ? byId[cur].nom : "Fichiers";

    let sousDossiers = [], items = [];
    if (cur === PJ) items = pieces.map((m) => ({ id: m.id, nom: m.fichier.nom, taille: m.fichier.taille, auteur: m.auteur, date: m.date, _f: m.fichier, pj: true }));
    else { sousDossiers = dossiers.filter((d) => d.parent === cur).sort(tri); items = fichiers.filter((f) => f.dossier === cur).sort(tri); }

    const crumbs = [`<button type="button" class="x-crumb" data-go="">${ic("folder")} Fichiers</button>`]
      .concat(cur === PJ ? [`<span class="x-crumb is-here">Pièces jointes des messages</span>`]
        : chemin(cur).map((d, n, arr) => n === arr.length - 1 ? `<span class="x-crumb is-here">${esc(d.nom)}</span>` : `<button type="button" class="x-crumb" data-go="${d.id}">${esc(d.nom)}</button>`))
      .join('<span class="x-sep">›</span>');

    const ligneDossier = (d) => `
      <div class="x-row is-dir" data-open="${d.id}" tabindex="0" role="button" aria-label="Ouvrir le dossier ${esc(d.nom)}">
        <span class="x-name">${ic("folder", "i x-ico is-dir")}<span>${esc(d.nom)}</span></span>
        <span class="x-col x-who">${esc(nomDe(d.auteur))}</span>
        <span class="x-col x-when">${dateCourte(d.date)}</span>
        <span class="x-col x-size">${contenu(d.id) ? `${contenu(d.id)} élément${contenu(d.id) > 1 ? "s" : ""}` : "Vide"}</span>
        <span class="x-acts">${peut(d) ? `
          <button type="button" class="x-act" data-rename-dir="${d.id}" title="Renommer">${ic("pencil")}</button>
          <button type="button" class="x-act" data-move-dir="${d.id}" title="Déplacer">${ic("move")}</button>
          <button type="button" class="x-act is-danger" data-del-dir="${d.id}" title="Supprimer">${ic("trash")}</button>` : ""}</span>
      </div>`;
    const ligneFichier = (f) => `
      <div class="x-row">
        <button type="button" class="x-name x-dl" data-dl="${f.id}" title="Télécharger">${ic(extIcon(f.nom), "i x-ico")}<span>${esc(f.nom)}</span></button>
        <span class="x-col x-who">${esc(nomDe(f.auteur))}</span>
        <span class="x-col x-when">${dateCourte(f.date)}</span>
        <span class="x-col x-size">${taille(f.taille)}</span>
        <span class="x-acts">
          <button type="button" class="x-act" data-dl="${f.id}" title="Télécharger">${ic("download")}</button>
          ${!f.pj && peut(f) ? `
          <button type="button" class="x-act" data-rename-file="${f.id}" title="Renommer">${ic("pencil")}</button>
          <button type="button" class="x-act" data-move-file="${f.id}" title="Déplacer">${ic("move")}</button>
          <button type="button" class="x-act is-danger" data-del-file="${f.id}" title="Supprimer">${ic("trash")}</button>` : ""}
        </span>
      </div>`;
    const lignePJ = cur === null && pieces.length ? `
      <div class="x-row is-dir is-virtual" data-open="${PJ}" tabindex="0" role="button" aria-label="Ouvrir les pièces jointes des messages">
        <span class="x-name">${ic("clip", "i x-ico is-virtual")}<span>Pièces jointes des messages</span></span>
        <span class="x-col x-who">Automatique</span><span class="x-col x-when"></span>
        <span class="x-col x-size">${pieces.length} élément${pieces.length > 1 ? "s" : ""}</span><span class="x-acts"></span>
      </div>` : "";

    const vide = !sousDossiers.length && !items.length && !lignePJ;
    box.innerHTML = `
      <div class="x-bar">
        <nav class="x-crumbs" aria-label="Emplacement">${crumbs}</nav>
        ${cur === PJ ? "" : `<div class="x-tools">
          <button type="button" class="btn btn-ghost-dark x-btn" id="x-newdir">${ic("folderplus")} Nouveau dossier</button>
          <label class="btn x-btn">${ic("upload")} Ajouter des fichiers<input type="file" id="x-up" multiple hidden></label>
        </div>`}
      </div>
      <div class="x-list" id="x-drop">
        <div class="x-row x-head" aria-hidden="true"><span class="x-name">Nom</span><span class="x-col x-who">Ajouté par</span><span class="x-col x-when">Date</span><span class="x-col x-size">Taille</span><span class="x-acts"></span></div>
        ${cur ? `<div class="x-row is-dir is-up" data-go="${cur === PJ ? "" : byId[cur].parent || ""}" tabindex="0" role="button" aria-label="Dossier parent"><span class="x-name">${ic("back", "i x-ico")}<span>..</span></span></div>` : ""}
        ${lignePJ}${sousDossiers.map(ligneDossier).join("")}${items.map(ligneFichier).join("")}
        ${vide ? `<div class="x-empty">${ic("upload")}<p><strong>Ce dossier est vide.</strong><br>Glissez des fichiers ici, ou utilisez « Ajouter des fichiers ».</p></div>` : ""}
        <div class="x-drophint">${ic("upload")} Déposer dans « ${esc(nomCourant)} »</div>
      </div>`;

    const aller = (id) => { state.dossier[cid] = id || null; explorer(box, canal, dossiers, fichiers, pieces); };
    const refaire = async (fn, msg) => { try { await fn(); if (msg) toast(`${ic("check")} ${msg}`, "ok"); } catch (err) { toast(esc(err.message), "err"); } route(); };
    const trouve = (id) => items.find((x) => x.id === id);

    box.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => aller(b.dataset.go)));
    box.querySelectorAll("[data-open]").forEach((r) => {
      r.addEventListener("click", (e) => { if (!e.target.closest(".x-act")) aller(r.dataset.open); });
      r.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === r) aller(r.dataset.open); });
    });
    box.querySelectorAll(".is-up").forEach((r) => r.addEventListener("keydown", (e) => { if (e.key === "Enter") aller(r.dataset.go); }));
    box.querySelectorAll("[data-dl]").forEach((b) => b.addEventListener("click", async () => {
      const f = trouve(b.dataset.dl); if (!f) return;
      try {
        const url = await api.fileUrl(f.pj ? f._f : f);
        const a = document.createElement("a"); a.href = url; a.download = f.nom; a.target = "_blank"; a.rel = "noopener";
        document.body.appendChild(a); a.click(); a.remove();
      } catch (err) { toast(esc(err.message), "err"); }
    }));

    const nb = document.getElementById("x-newdir");
    if (nb) nb.addEventListener("click", async () => {
      const nom = (prompt(`Nom du nouveau dossier dans « ${nomCourant} » :`) || "").trim();
      if (nom) refaire(() => api.createFolder(cid, cur, nom), `Dossier « ${esc(nom)} » créé.`);
    });
    const envoyer = async (liste) => {
      if (cur === PJ || !liste.length) return;
      const trop = liste.filter((f) => f.size > 25 * 1048576);
      if (trop.length) toast(`${trop.length} fichier(s) de plus de 25 Mo ignoré(s).`, "err");
      const bons = liste.filter((f) => f.size <= 25 * 1048576);
      if (!bons.length) return;
      box.classList.add("is-busy");
      let n = 0;
      for (const f of bons) {
        toast(`Envoi de ${esc(f.name)} (${++n}/${bons.length})…`);
        try { await api.uploadFile(cid, cur, f); } catch (err) { toast(`${esc(f.name)} : ${esc(err.message)}`, "err"); }
      }
      box.classList.remove("is-busy");
      toast(`${ic("check")} ${bons.length > 1 ? `${bons.length} fichiers ajoutés` : "Fichier ajouté"} dans « ${esc(nomCourant)} ».`, "ok");
      route();
    };
    const up = document.getElementById("x-up");
    if (up) up.addEventListener("change", () => envoyer([...up.files]));

    // Glisser-déposer
    const zone = document.getElementById("x-drop");
    if (cur !== PJ) {
      let compte = 0;
      zone.addEventListener("dragenter", (e) => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); compte++; zone.classList.add("is-over"); } });
      zone.addEventListener("dragover", (e) => { if ([...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
      zone.addEventListener("dragleave", () => { if (--compte <= 0) { compte = 0; zone.classList.remove("is-over"); } });
      zone.addEventListener("drop", (e) => { e.preventDefault(); compte = 0; zone.classList.remove("is-over"); envoyer([...e.dataTransfer.files]); });
    }

    box.querySelectorAll("[data-rename-dir]").forEach((b) => b.addEventListener("click", () => {
      const d = byId[b.dataset.renameDir]; const nom = (prompt("Nouveau nom du dossier :", d.nom) || "").trim();
      if (nom && nom !== d.nom) refaire(() => api.renameFolder(d.id, nom), "Dossier renommé.");
    }));
    box.querySelectorAll("[data-del-dir]").forEach((b) => b.addEventListener("click", () => {
      const d = byId[b.dataset.delDir];
      if (contenu(d.id)) { toast("Videz d'abord ce dossier (déplacez ou supprimez son contenu).", "err"); return; }
      if (confirm(`Supprimer le dossier « ${d.nom} »?`)) refaire(() => api.deleteFolder(d.id), "Dossier supprimé.");
    }));
    box.querySelectorAll("[data-move-dir]").forEach((b) => b.addEventListener("click", async () => {
      const d = byId[b.dataset.moveDir];
      const interdit = new Set([d.id]); let ajout = true;
      while (ajout) { ajout = false; dossiers.forEach((x) => { if (x.parent && interdit.has(x.parent) && !interdit.has(x.id)) { interdit.add(x.id); ajout = true; } }); }
      const dest = await choisirDossier(`Déplacer le dossier « ${d.nom} »`, dossiers.filter((x) => !interdit.has(x.id)), chemin, d.parent);
      if (dest !== undefined && dest !== d.parent) refaire(() => api.moveFolder(d.id, dest), "Dossier déplacé.");
    }));
    box.querySelectorAll("[data-rename-file]").forEach((b) => b.addEventListener("click", () => {
      const f = trouve(b.dataset.renameFile); const nom = (prompt("Nouveau nom du fichier :", f.nom) || "").trim();
      if (nom && nom !== f.nom) refaire(() => api.renameFile(f.id, nom), "Fichier renommé.");
    }));
    box.querySelectorAll("[data-move-file]").forEach((b) => b.addEventListener("click", async () => {
      const f = trouve(b.dataset.moveFile);
      const dest = await choisirDossier(`Déplacer « ${f.nom} »`, dossiers, chemin, f.dossier);
      if (dest !== undefined && dest !== f.dossier) refaire(() => api.moveFile(f.id, dest), "Fichier déplacé.");
    }));
    box.querySelectorAll("[data-del-file]").forEach((b) => b.addEventListener("click", () => {
      const f = trouve(b.dataset.delFile);
      if (confirm(`Supprimer « ${f.nom} »? Cette action est définitive.`)) refaire(() => api.deleteFile(f.id), "Fichier supprimé.");
    }));
  }

  // Fenêtre de choix d'un dossier de destination. Renvoie l'id, null (racine) ou undefined (annulé).
  function choisirDossier(titre, dossiers, chemin, actuel) {
    const options = [{ id: null, label: "Fichiers (racine du canal)" }].concat(
      dossiers.map((d) => ({ id: d.id, label: chemin(d.id).map((x) => x.nom).join(" › ") }))
        .sort((a, b) => a.label.localeCompare(b.label, "fr", { numeric: true })));
    return new Promise((res) => {
      const m = document.createElement("div");
      m.className = "m-modal";
      m.innerHTML = `<div class="m-modal-box" role="dialog" aria-modal="true" aria-labelledby="cd-t">
        <h2 id="cd-t">${ic("move")} ${esc(titre)}</h2>
        <div class="x-pick">${options.map((o, n) => `<label class="x-pick-row${o.id === actuel ? " is-current" : ""}">
          <input type="radio" name="cd" value="${n}"${o.id === actuel ? " checked" : ""}>${ic("folder")}<span>${esc(o.label)}</span>${o.id === actuel ? '<small>actuel</small>' : ""}</label>`).join("")}</div>
        <div class="m-modal-actions"><button class="btn" type="button" id="cd-ok">Déplacer ici</button><button class="m-link" type="button" id="cd-no">Annuler</button></div>
      </div>`;
      document.body.appendChild(m);
      const fin = (v) => { m.remove(); res(v); };
      m.querySelector("#cd-no").addEventListener("click", () => fin(undefined));
      m.addEventListener("click", (e) => { if (e.target === m) fin(undefined); });
      m.querySelector("#cd-ok").addEventListener("click", () => {
        const r = m.querySelector("input[name=cd]:checked"); fin(r ? options[Number(r.value)].id : undefined);
      });
    });
  }

  /* ---------- Profil ---------- */

  async function viewProfil(main) {
    const me = state.me;
    const pushOk = "Notification" in window;
    main.innerHTML = `
      <div class="m-head"><div><p class="kicker">Mon compte</p><h1 class="m-h1">${esc(me.nom)}</h1><p class="m-muted">${esc(me.courriel)} · ${esc(me.role)}${me.admin ? " · administrateur" : ""}</p></div></div>
      <div class="m-card m-settings">
        <h2 class="m-h2">${ic("bell")} Notifications</h2>
        <label class="m-switch"><input type="checkbox" id="p-mail"${me.prefs.courriel ? " checked" : ""}><span class="m-switch-ui"></span>
          <span><strong>Recevoir les annonces importantes par courriel</strong><small>Annulations, changements d'horaire, rappels d'inscription.</small></span></label>
        <label class="m-switch"><input type="checkbox" id="p-push"${me.prefs.push ? " checked" : ""}${pushOk ? "" : " disabled"}><span class="m-switch-ui"></span>
          <span><strong>Notifications sur cet appareil</strong><small>${pushOk ? "Étape 2 du projet. Sur iPhone, il faudra d'abord ajouter le site à l'écran d'accueil." : "Ce navigateur ne permet pas les notifications."}</small></span></label>
      </div>
      <div class="m-card m-settings">
        <h2 class="m-h2">${ic("user")} Mon nom</h2>
        <form id="p-name" class="m-inline"><div class="field"><label for="p-nom" class="sr">Nom</label><input id="p-nom" value="${esc(me.nom)}" required></div><button class="btn btn-dark" type="submit">Enregistrer</button></form>
      </div>
      <button class="m-logout" id="logout" type="button">${ic("out")} Se déconnecter</button>`;
    document.getElementById("p-mail").addEventListener("change", async (e) => {
      await api.updateUser(me.id, { pref_courriel: e.target.checked }); me.prefs.courriel = e.target.checked; toast("Préférence enregistrée.", "ok");
    });
    document.getElementById("p-push").addEventListener("change", async (e) => {
      if (e.target.checked && pushOk && Notification.permission !== "granted") {
        const p = await Notification.requestPermission();
        if (p !== "granted") { e.target.checked = false; toast("Les notifications sont bloquées dans ce navigateur.", "err"); return; }
      }
      await api.updateUser(me.id, { pref_push: e.target.checked }); me.prefs.push = e.target.checked; toast("Préférence enregistrée.", "ok");
    });
    document.getElementById("p-name").addEventListener("submit", async (e) => {
      e.preventDefault(); const nom = document.getElementById("p-nom").value.trim(); if (!nom) return;
      await api.updateUser(me.id, { nom }); me.nom = nom; state.people[me.id] = { ...(state.people[me.id] || {}), nom }; toast("Nom enregistré.", "ok"); boot();
    });
    document.getElementById("logout").addEventListener("click", async () => { await api.signOut(); state.me = null; renderLogin(); });
  }

  /* ---------- Administration ---------- */

  async function viewAdmin(main) {
    if (!isAdmin()) { main.innerHTML = `<p class="m-empty">Réservé aux administrateurs.</p>`; return; }
    const [users, invs, chans] = await Promise.all([api.listUsers(), api.listInvitations(), api.allChannels()]);
    const priv = chans.filter((c) => !c.tous);
    const roles = ["Parent", "Nageur", "Entraîneur", "CA", "Bénévole"];
    const roleSel = (id, v) => `<select data-role="${id}" aria-label="Rôle">${roles.map((r) => `<option${r === v ? " selected" : ""}>${r}</option>`).join("")}</select>`;
    main.innerHTML = `
      <div class="m-head"><div><p class="kicker">Administration</p><h1 class="m-h1">Membres et canaux</h1>
        <p class="m-muted">${users.length} membres · ${chans.length} canaux</p></div></div>

      <form class="m-card m-invite" id="inv-form">
        <h2 class="m-h2">${ic("plus")} Inviter un membre</h2>
        <div class="m-grid">
          <div class="field"><label for="i-nom">Nom</label><input id="i-nom" required placeholder="Prénom Nom"></div>
          <div class="field"><label for="i-mail">Courriel</label><input id="i-mail" type="email" required placeholder="parent@exemple.com"></div>
          <div class="field"><label for="i-role">Rôle</label><select id="i-role">${roles.map((r) => `<option>${r}</option>`).join("")}</select></div>
        </div>
        ${priv.length ? `<fieldset class="m-chans"><legend>Accès aux canaux privés</legend>${priv.map((c) => `<label class="m-check"><input type="checkbox" name="i-canal" value="${esc(c.id)}"> ${ic("lock")} ${esc(c.nom)}</label>`).join("")}</fieldset>` : ""}
        <div class="m-compose-foot">
          <label class="m-check"><input type="checkbox" id="i-admin"> Administrateur (peut publier des annonces et gérer les membres)</label>
          <button class="btn" type="submit">Envoyer l'invitation ${ic("send")}</button>
        </div>
      </form>

      ${invs.length ? `<div class="m-card"><h2 class="m-h2">${ic("mail")} Invitations en attente</h2>
        ${invs.map((i) => `<div class="m-inv-row"><span><strong>${esc(i.nom)}</strong> · ${esc(i.courriel)} · ${esc(i.role)}</span><button class="m-link" data-cancel="${esc(i.courriel)}">Annuler</button></div>`).join("")}</div>` : ""}

      <div class="m-card m-table-wrap">
        <h2 class="m-h2">${ic("user")} Membres</h2>
        <table class="m-table">
          <thead><tr><th>Nom</th><th>Rôle</th><th>Admin</th>${priv.map((c) => `<th class="m-th-chan" title="${esc(c.nom)}">${ic("lock")} ${esc(c.nom)}</th>`).join("")}<th></th></tr></thead>
          <tbody>${users.map((u) => `<tr>
            <td><span class="avatar sm">${initials(u.nom)}</span><span><strong>${esc(u.nom)}</strong><small>${esc(u.courriel)}</small></span></td>
            <td>${roleSel(u.id, u.role)}</td>
            <td><input type="checkbox" data-admin="${u.id}"${u.admin ? " checked" : ""}${u.id === state.me.id ? " disabled title=\"Vous ne pouvez pas retirer vos propres droits\"" : ""} aria-label="Administrateur"></td>
            ${priv.map((c) => `<td><input type="checkbox" data-mem="${esc(c.id)}|${u.id}"${u.canaux.includes(c.id) ? " checked" : ""} aria-label="Accès à ${esc(c.nom)}"></td>`).join("")}
            <td>${u.id === state.me.id ? "" : `<button class="m-del static" data-remove="${u.id}" title="Retirer ce membre">${ic("trash")}</button>`}</td>
          </tr>`).join("")}</tbody>
        </table>
      </div>

      <div class="m-card">
        <h2 class="m-h2">${ic("hash")} Canaux</h2>
        <div class="m-chan-list">${chans.map((c) => `<div class="m-chan-row">${ic(c.tous ? "hash" : "lock")}<span><strong>${esc(c.nom)}</strong><small>${c.tous ? "Tous les membres" : "Sur invitation"} · ${esc(c.description)}</small></span>${c.id === "general" ? "" : `<button class="m-del static" data-delchan="${esc(c.id)}" title="Supprimer le canal">${ic("trash")}</button>`}</div>`).join("")}</div>
        <form id="chan-form" class="m-grid m-newchan">
          <div class="field"><label for="c-nom">Nouveau canal</label><input id="c-nom" required placeholder="Ex. Comité de financement"></div>
          <div class="field"><label for="c-desc">Description</label><input id="c-desc" placeholder="À quoi sert ce canal?"></div>
          <div class="field"><label for="c-tous">Accès</label><select id="c-tous"><option value="0">Sur invitation (privé)</option><option value="1">Tous les membres</option></select></div>
          <button class="btn btn-dark" type="submit">Créer</button>
        </form>
      </div>`;

    document.getElementById("inv-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const inv = { nom: document.getElementById("i-nom").value.trim(), courriel: document.getElementById("i-mail").value.trim(), role: document.getElementById("i-role").value,
        admin: document.getElementById("i-admin").checked, canaux: [...main.querySelectorAll("[name=i-canal]:checked")].map((x) => x.value) };
      try {
        const r = await api.invite(inv);
        if (r.simule) toast(`${ic("check")} ${esc(inv.nom)} est ajouté. En démo, choisissez son nom dans « Voir en tant que » pour essayer son compte.`, "ok");
        else if (r.envoye) toast(`${ic("check")} Invitation envoyée à ${esc(inv.courriel)}.`, "ok");
        else toast(`Invitation enregistrée, mais le courriel n'est pas parti (${esc(r.envoiEchoue)}). La personne peut se connecter elle-même avec son adresse.`, "err");
        state.people = await api.annuaire(); route();
      } catch (err) { toast(esc(err.message), "err"); }
    });
    main.querySelectorAll("[data-cancel]").forEach((b) => b.addEventListener("click", async () => { await api.cancelInvitation(b.dataset.cancel); route(); }));
    main.querySelectorAll("[data-role]").forEach((s) => s.addEventListener("change", async () => { await api.updateUser(s.dataset.role, { role: s.value }); toast("Rôle modifié.", "ok"); }));
    main.querySelectorAll("[data-admin]").forEach((c) => c.addEventListener("change", async () => { await api.updateUser(c.dataset.admin, { admin: c.checked }); toast("Droits modifiés.", "ok"); }));
    main.querySelectorAll("[data-mem]").forEach((c) => c.addEventListener("change", async () => {
      const [cid, id] = c.dataset.mem.split("|"); await api.setMembership(cid, id, c.checked); toast(c.checked ? "Accès accordé." : "Accès retiré.", "ok");
    }));
    main.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Retirer ce membre? Son compte et ses messages seront supprimés.")) return; await api.removeUser(b.dataset.remove); route();
    }));
    main.querySelectorAll("[data-delchan]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Supprimer ce canal et tous ses messages et fichiers?")) return; await api.deleteChannel(b.dataset.delchan); await boot();
    }));
    document.getElementById("chan-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api.createChannel({ nom: document.getElementById("c-nom").value.trim(), description: document.getElementById("c-desc").value.trim(), tous: document.getElementById("c-tous").value === "1" });
        toast(`${ic("check")} Canal créé. Donnez-y accès aux membres dans le tableau.`, "ok"); await boot(); location.hash = "admin";
      } catch (err) { toast(esc(err.message), "err"); }
    });
  }

  /* ---------- Routage et rafraîchissement ---------- */

  function refreshBadges() {
    document.querySelectorAll(".m-nav-item").forEach((a) => {
      const key = a.getAttribute("href").slice(1).replace(/^canal\//, ""), n = state.unread[key === "annonces" ? "annonces" : key];
      let b = a.querySelector(".m-badge");
      if (n) { if (!b) { b = document.createElement("span"); b.className = "m-badge"; a.appendChild(b); } b.textContent = n; }
      else if (b) b.remove();
    });
  }

  async function route() {
    const h = location.hash.slice(1) || "annonces";
    if (h !== state.route) state.tab = "messages";
    state.route = h;
    document.querySelectorAll(".m-nav-item").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + h));
    const main = document.getElementById("main"); if (!main) return;
    try {
      if (h.startsWith("canal/")) await viewCanal(main, h.slice(6));
      else if (h === "admin") await viewAdmin(main);
      else if (h === "profil") await viewProfil(main);
      else await viewAnnonces(main);
    } catch (err) { main.innerHTML = `<p class="m-empty m-error">Erreur : ${esc(err.message)}</p>`; }
  }

  async function boot() {
    state.me = await api.session();
    if (!state.me) return renderLogin();
    [state.channels, state.people, state.unread] = await Promise.all([api.listChannels(), api.annuaire(), api.unread()]);
    await renderShell();
    await route();
  }

  let pending = null;
  api.subscribe(async (evt) => {
    if (evt === "auth") return boot();
    clearTimeout(pending);
    pending = setTimeout(async () => {
      if (!state.me) return;
      state.unread = await api.unread(); refreshBadges();
      // Recharge la vue si on regarde un fil qui vient de changer (et qu'on n'est pas en train d'écrire).
      const typing = document.activeElement && ["TEXTAREA", "INPUT"].includes(document.activeElement.tagName) && document.activeElement.value;
      if (!typing && (state.route === "annonces" || state.route.startsWith("canal/"))) route();
    }, 300);
  });
  addEventListener("hashchange", route);
  boot();
})();
