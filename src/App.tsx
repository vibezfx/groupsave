import { useState, useEffect, useRef } from "react";
import { supabase as db } from "./integrations/supabase/client";
import { parse, formatFile, normalize, digest, Person } from "./contacts";
import {
  Users,
  History,
  Settings,
  ArrowRight,
  Download,
  Plus,
  Upload,
  Check,
  Copy,
  ShieldCheck,
  ChevronLeft,
  Search,
} from "lucide-react";
const native = (window as any).gsPhonebook;
const params = new URLSearchParams(location.search),
  token = params.get("join"),
  base = native
    ? import.meta.env.VITE_GROUPSAVE_URL || ""
    : location.origin + "/",
  ref = params.get("reference");
const brand = (
  <div className="brand">
    <img src="/gs.svg" width="36" />
    GroupSave
  </div>
);
const date = (d: string) =>
  new Date(d).toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }) + " WAT";
const countdown = (d: string) => {
  const m = Math.ceil((Date.parse(d) - Date.now()) / 60000);
  return m > 0
    ? [
        m >= 1440 ? Math.floor(m / 1440) + "d" : "",
        (Math.floor(m / 60) % 24) + "h",
        (m % 60) + "m",
      ].join(" ")
    : "";
};
async function api(op: string, p: object = {}) {
  const { data, error } = await (db.rpc as any)("gs_api", { op, p });
  if (error)
    throw Error(
      error.code === "P0002"
        ? "This group is unavailable. Check your link."
        : error.code === "23505"
          ? "That number is already listed."
          : error.message,
    );
  return data;
}
async function payment(body: object) {
  const { data, error } = await db.functions.invoke("groupsave-pay", { body });
  if (error || !data?.ok)
    throw Error(
      "Checkout is unavailable. If charged, keep your reference and retry verification.",
    );
  return data;
}
type Group = {
  title: string;
  id: string;
  kind: string;
  token: string;
  size: number;
  until_at: string;
};
type Home = {
  groups: Group[];
  left: number;
  reset: string;
  previous: string[];
  history: { title: string; size: number; ts: string; paid: boolean }[];
  admin?: { groups: number; exports: number; revenue: number };
};
function useTask() {
  const [busy, setBusy] = useState(false),
    [msg, say] = useState("");
  async function run(f: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    say("");
    try {
      await f();
    } catch (e) {
      say((e as Error).message || "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return {
    busy,
    run,
    say,
    note: msg ? (
      <div className="notice" role="status">
        {msg}
        <button aria-label="Dismiss" onClick={() => say("")}>
          ×
        </button>
      </div>
    ) : null,
  };
}
export default function App() {
  const [user, setUser] = useState<any>(undefined),
    [mode, change] = useState(
      params.has("reset") || location.hash.includes("type=recovery")
        ? "Reset password"
        : token
          ? "Sign in"
          : "Home",
    );
  const { busy, run, say, note } = useTask();
  useEffect(() => {
    db.auth
      .getSession()
      .then(({ data }) => setUser(data.session?.user || null));
    const { data } = db.auth.onAuthStateChange((ev, s) => {
      if (ev === "PASSWORD_RECOVERY") change("Reset password");
      setUser(s?.user || null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  if (user === undefined)
    return (
      <main>
        {brand}
        <p>Opening GroupSave…</p>
      </main>
    );
  if (user && mode !== "Reset password")
    return <Dashboard key={user.id} user={user} />;
  const reset = mode === "Reset password",
    signup = mode === "Create account",
    forgot = mode === "Forgot password";
  return (
    <>
      <header>
        {brand}
        <button onClick={() => change("Sign in")}>
          Sign in <ArrowRight />
        </button>
      </header>
      <main className="landing">
        <div>
          <b className="tag">CONTACT MANAGEMENT</b>
          <h1>
            {token ? (
              "Join a shared list"
            ) : (
              <>
                One group.
                <br />
                <em>One download.</em>
              </>
            )}
          </h1>
          <p>
            {token
              ? "Sign in to see the group and choose whether to share your contact with its organiser."
              : "Collect contacts with a link you can share on WhatsApp, or bring your own list. Skip duplicates and save everyone in one file."}
          </p>
          {mode === "Home" && (
            <button
              className="primary"
              onClick={() => change("Create account")}
            >
              Get started free <ArrowRight />
            </button>
          )}
          <p className="fine">
            10 free contacts daily · ₦900 per group for 7 days
          </p>
        </div>
        {mode === "Home" ? (
          <section className="demo">
            <div className="line">
              <b>Class of 2026</b>
              <small>Example</small>
            </div>
            <h2>Ready to save</h2>
            {["Amaka Obi", "Samuel Ade", "Fatima Bello"].map((name, i) => (
              <div key={name} className="person">
                <i>{name[0]}</i>
                <span>
                  {name}
                  <small>UNN 026 · 00{i + 1}</small>
                </span>
                <Check />
              </div>
            ))}
            <div className="line">
              <ShieldCheck />
              Duplicates filtered
            </div>
          </section>
        ) : (
          <section>
            <h2>{mode}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget),
                  email = String(fd.get("email")).trim(),
                  password = String(fd.get("password"));
                run(async () => {
                  const redirect =
                    base + (token ? "?join=" + encodeURIComponent(token) : "");
                  const { error } = reset
                    ? await db.auth.updateUser({ password })
                    : forgot
                      ? await db.auth.resetPasswordForEmail(email, {
                          redirectTo: base + "?reset=1",
                        })
                      : signup
                        ? await db.auth.signUp({
                            email,
                            password,
                            options: {
                              emailRedirectTo: base ? redirect : undefined,
                            },
                          })
                        : await db.auth.signInWithPassword({ email, password });
                  if (error) throw error;
                  if (reset) {
                    history.replaceState(null, "", "/");
                    change("Home");
                  } else if (forgot || signup)
                    say("Check your email for a link to continue.");
                });
              }}
            >
              {!reset && (
                <label>
                  Email address
                  <input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                  />
                </label>
              )}
              {!forgot && (
                <label>
                  Password
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={8}
                    autoComplete={
                      signup || reset ? "new-password" : "current-password"
                    }
                  />
                </label>
              )}
              <button className="primary" disabled={busy}>
                {forgot ? "Email reset link" : mode}
                <ArrowRight />
              </button>
            </form>
            {!reset && (
              <div className="line">
                <button
                  onClick={() =>
                    change(signup || forgot ? "Sign in" : "Create account")
                  }
                >
                  {signup || forgot ? "Sign in" : "Create account"}
                </button>
                {!signup && !forgot && (
                  <button onClick={() => change("Forgot password")}>
                    Forgot password?
                  </button>
                )}
              </div>
            )}
          </section>
        )}
      </main>
      {note}
    </>
  );
}
function Dashboard({ user }: { user: any }) {
  const [home, H] = useState<Home>(),
    [page, P] = useState("Groups"),
    [gid, G] = useState(""),
    [invite, I] = useState<any>(),
    [rows, R] = useState<Person[]>([]),
    [phone, B] = useState(new Set<string>()),
    [selected, S] = useState<string[]>([]),
    [q, Q] = useState(""),
    [prefix, F] = useState(""),
    [skip, K] = useState(true),
    [fmt, M] = useState("VCF"),
    [file, D] = useState(""),
    [clock, T] = useState(Date.now()),
    [creating, C] = useState(false),
    [stats, A] = useState(""),
    [loaded, L] = useState(false);
  const { busy, run, say, note } = useTask(),
    request = useRef(""),
    uploads = useRef(new Map<string, Person[]>());
  const g = home?.groups.find((b) => b.id === gid),
    until = g && countdown(g.until_at),
    cap = until ? 5000 : home?.left || 0;
  async function refresh() {
    H(await api("home"));
  }
  useEffect(() => {
    run(async () => {
      if (token) {
        I(await api("invite", { token }));
        return;
      }
      await refresh();
      if (ref) {
        await payment({ reference: ref });
        history.replaceState(null, "", "/");
        await refresh();
        say("Payment verified. Your group is unlocked.");
      }
    });
    const timer = setInterval(() => T(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (home && Date.parse(home.reset) <= clock) run(refresh);
  }, [clock]);
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file);
    },
    [file],
  );
  function clear() {
    S([]);
    D("");
    Q("");
    F("");
    K(true);
    A("");
    L(false);
    R([]);
    request.current = "";
  }
  async function open(b: Group) {
    clear();
    G(b.id);
    C(false);
    const data =
      b.kind === "invite"
        ? await api("list", { gid: b.id })
        : uploads.current.get(b.id);
    if (data) {
      R(data);
      L(true);
    }
  }
  const nav = (s: string) => {
    P(s);
    G("");
    clear();
    C(false);
    say("");
    run(refresh);
  };
  const previous = new Set(home?.previous),
    available = rows.filter(
      (r) => !phone.has(r.hash) && (!skip || !previous.has(r.hash)),
    ),
    visible = available.filter((r) =>
      (r.name + (r.phone || r.last)).toLowerCase().includes(q.toLowerCase()),
    ),
    chosen = available.filter((r) => selected.includes(r.id));
  function choose(ids: string[]) {
    S(ids);
    request.current = "";
  }
  function importer(book: boolean) {
    return (
      <label className="action">
        <Upload />
        {book ? "Compare phonebook" : "Load group file"}
        <input
          type="file"
          hidden
          disabled={busy}
          accept=".vcf,.csv"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            run(async () => {
              if (f.size > 8000000) throw Error("Choose a file under 8 MB.");
              const { people, duplicates, invalid } = await parse(
                await f.text(),
                user.id,
              );
              choose([]);
              if (book) {
                B(new Set(people.map((x) => x.hash)));
                say(people.length + " phonebook numbers checked.");
              } else {
                uploads.current.set(gid, people);
                R(people);
                L(true);
                D("");
                A(
                  duplicates +
                    " duplicates and " +
                    invalid +
                    " invalid numbers removed.",
                );
              }
            });
          }}
        />
      </label>
    );
  }
  async function compareDevice() {
    const { numbers } = await native.compare();
    const hashes = await Promise.all(
      numbers.map((n: string) => digest(user.id + n)),
    );
    B(new Set<string>(hashes));
    choose([]);
    say(hashes.length + " numbers compared on this device.");
  }
  async function download(direct = false) {
    if (!g || !chosen.length || chosen.length > cap) return;
    if (direct) {
      if (
        !window.confirm(
          "Save " +
            chosen.length +
            " contacts to this phone? Existing numbers will be skipped.",
        )
      )
        return;
      await native.prepare();
    }
    request.current ||= crypto.randomUUID();
    const result: Person[] = await api("export", {
      gid,
      request: request.current,
      ids: chosen.map((c) => c.id),
    });
    if (direct) {
      const people = (g.kind === "invite" ? result : chosen).map((r) => ({
        name: (prefix + " " + r.name).trim(),
        phone: r.phone,
      }));
      const { saved } = await native.save({ people });
      choose([]);
      await refresh();
      say(saved + " contacts saved. " + (people.length - saved) + " skipped.");
      return;
    }
    const body = formatFile(g.kind === "invite" ? result : chosen, prefix, fmt);
    const url = URL.createObjectURL(
      new Blob([body], { type: fmt === "CSV" ? "text/csv" : "text/vcard" }),
    );
    D(url);
    const a = document.createElement("a");
    a.download = "GroupSave." + fmt.toLowerCase();
    a.href = url;
    a.click();
    choose([]);
    say("File ready. Open it on your phone to import the contacts.");
    await refresh();
  }
  const link = base + "?join=" + g?.token;
  return (
    <>
      <header>
        {brand}
        <nav>
          {!token &&
            ["Groups", "History", "Settings"].map((s, i) => (
              <button
                key={s}
                disabled={busy}
                className={page === s ? "active" : ""}
                onClick={() => nav(s)}
              >
                {[<Users />, <History />, <Settings />][i]}
                {s}
              </button>
            ))}
        </nav>
        <button
          onClick={async () => {
            await db.auth.signOut({ scope: "local" });
            location.replace(base);
          }}
        >
          Sign out
        </button>
      </header>
      <main>
        {note}
        {busy && <progress />}
        {token ? (
          <section className="narrow">
            <a href="/">My groups</a>
            <h2>{invite?.title || "Group invitation"}</h2>
            {invite && (
              <>
                <p>
                  {invite.joined
                    ? "Your contact is listed. You can update it or withdraw. Past downloads cannot be recalled."
                    : "Only share your own details. The organiser can save them to their phone."}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    run(async () => {
                      const phone = normalize(String(fd.get("phone")));
                      if (!phone) throw Error("Enter a valid phone number.");
                      I(
                        await api("join", {
                          token,
                          phone,
                          label: fd.get("label"),
                          consent: true,
                        }),
                      );
                      say("Your details were saved.");
                    });
                  }}
                >
                  <label>
                    Your name
                    <input name="label" maxLength={70} required />
                  </label>
                  <label>
                    Phone number
                    <input
                      name="phone"
                      type="tel"
                      required
                      placeholder="+234…"
                    />
                  </label>
                  <label>
                    <input type="checkbox" required /> I agree to share my name
                    and number with this organiser for contact export.
                  </label>
                  <button disabled={busy} className="primary">
                    {invite.joined ? "Update contact" : "Share my contact"}
                  </button>
                </form>
                {invite.joined && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        I(await api("leave", { token }));
                        say("Contact removed.");
                      })
                    }
                  >
                    Withdraw my contact
                  </button>
                )}
              </>
            )}
          </section>
        ) : !home ? (
          <button disabled={busy} onClick={() => run(refresh)}>
            Reload groups
          </button>
        ) : (
          <>
            <div className="hero">
              <div>
                {g && (
                  <button disabled={busy} onClick={() => nav("Groups")}>
                    <ChevronLeft /> All groups
                  </button>
                )}
                <h2>{g?.title || page}</h2>
                <span>
                  {g
                    ? until
                      ? until + " left on this pass"
                      : "Free plan"
                    : user.email}
                </span>
              </div>
              <div>
                <b>{home.left} / 10 free today</b>
                <small>Resets in {countdown(home.reset)} · midnight WAT</small>
              </div>
            </div>
            {page === "History" ? (
              <section>
                <h2>Recent exports</h2>
                {!home.history.length && (
                  <p>Your first export will appear here.</p>
                )}
                {home.history.map((x, i) => (
                  <div className="person" key={i}>
                    <span>
                      {x.title}
                      <small>
                        {date(x.ts)} · {x.paid ? "Group pass" : "Free"}
                      </small>
                    </span>
                    {x.size} contacts
                  </div>
                ))}
              </section>
            ) : page === "Settings" ? (
              <section>
                <h2>Account</h2>
                <p>{user.email}</p>
                <h3>Phonebook comparison</h3>
                <p>
                  Group files and phonebook comparisons stay in this tab.
                  Reloading clears them. The server stores export fingerprints
                  to skip previous downloads. Contacts submitted by invitation
                  are stored in the group.
                </p>
                {native && (
                  <button disabled={busy} onClick={() => run(compareDevice)}>
                    Compare device contacts
                  </button>
                )}
                {importer(true)}
                {phone.size > 0 && (
                  <button onClick={() => B(new Set())}>
                    Clear {phone.size} numbers
                  </button>
                )}
                <h3>Install on iPhone</h3>
                <p>
                  In Safari, tap Share → Add to Home Screen. To save a VCF, open
                  the download and confirm the import.
                </p>
                {home.admin && (
                  <p>
                    Admin · {home.admin.groups} groups · {home.admin.exports}{" "}
                    exports · ₦{home.admin.revenue} gross sales
                  </p>
                )}
              </section>
            ) : !g ? (
              <section>
                <div className="line">
                  <h2>Your lists</h2>
                  <button
                    disabled={busy}
                    className="primary"
                    onClick={() => C(!creating)}
                  >
                    {creating ? (
                      "Cancel"
                    ) : (
                      <>
                        <Plus />
                        New group
                      </>
                    )}
                  </button>
                </div>
                {creating ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      run(async () => {
                        const id = await api("create", {
                          title: fd.get("title"),
                          kind: fd.get("kind"),
                        });
                        const next = await api("home");
                        H(next);
                        await open(next.groups.find((b: Group) => b.id === id));
                      });
                    }}
                  >
                    <label>
                      Group name
                      <input
                        name="title"
                        maxLength={70}
                        placeholder="e.g. UNN Class of 2026"
                        required
                      />
                    </label>
                    <label>
                      Contact source
                      <select name="kind">
                        <option value="invite">
                          Collect with a WhatsApp share link
                        </option>
                        <option value="local">Import a VCF or CSV file</option>
                      </select>
                    </label>
                    <button className="primary" disabled={busy}>
                      Create group <ArrowRight />
                    </button>
                  </form>
                ) : (
                  <>
                    {!home.groups.length && (
                      <div className="empty">
                        <Users />
                        <h3>Start your first group</h3>
                        <p>
                          Share a link for members to opt in or load an
                          authorised contact file.
                        </p>
                      </div>
                    )}
                    {home.groups.map((b) => (
                      <button
                        className="person"
                        key={b.id}
                        disabled={busy}
                        onClick={() => run(() => open(b))}
                      >
                        <i>{b.title[0]}</i>
                        <span>
                          {b.title}
                          <small>
                            {b.kind === "invite"
                              ? b.size + " members"
                              : "File import"}{" "}
                            · {countdown(b.until_at) || "Free"}
                          </small>
                        </span>
                        <ArrowRight />
                      </button>
                    ))}
                  </>
                )}
              </section>
            ) : (
              <div className="grid">
                <section>
                  <h2>Group contacts</h2>
                  {g.kind === "invite" && native && !base ? (
                    <p>
                      Invite links become available once a public website is
                      configured.
                    </p>
                  ) : g.kind === "invite" ? (
                    <>
                      <div className="line">
                        <a
                          className="action"
                          target="_blank"
                          rel="noreferrer"
                          href={
                            "https://wa.me/?text=" +
                            encodeURIComponent(
                              "Join my contact list for " +
                                g.title +
                                " " +
                                link,
                            )
                          }
                        >
                          Share on WhatsApp
                        </a>
                        <button
                          onClick={() =>
                            run(async () => {
                              await navigator.clipboard.writeText(link);
                              say("Link copied.");
                            })
                          }
                        >
                          <Copy />
                          Copy link
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => run(() => open(g))}
                        >
                          Refresh
                        </button>
                      </div>
                      <p>
                        Members sign in and share their details. Numbers stay
                        masked until export.
                      </p>
                    </>
                  ) : (
                    <>
                      <p>
                        Use a VCF or CSV with Name and Phone columns. Reload
                        your file when you return.
                      </p>
                      {importer(false)}
                      <small>{stats}</small>
                    </>
                  )}
                  {loaded && (
                    <>
                      <div className="search">
                        <Search />
                        <input
                          aria-label="Search contacts"
                          placeholder="Search contacts"
                          value={q}
                          onChange={(e) => Q(e.target.value)}
                        />
                      </div>
                      <div className="line">
                        <small>
                          {visible.length} shown ·{" "}
                          {rows.length - available.length} skipped
                        </small>
                        <button
                          disabled={busy || !cap}
                          onClick={() =>
                            choose(
                              selected.length
                                ? []
                                : visible.slice(0, cap).map((v) => v.id),
                            )
                          }
                        >
                          {selected.length
                            ? "Clear selection"
                            : "Select " + Math.min(visible.length, cap)}
                        </button>
                      </div>
                      <div className="scroll">
                        {visible.map((v) => (
                          <label className="person" key={v.id}>
                            <i>{v.name[0]}</i>
                            <span>
                              {v.name}
                              <small>{v.phone || "•••• " + v.last}</small>
                            </span>
                            <input
                              type="checkbox"
                              checked={selected.includes(v.id)}
                              disabled={
                                busy ||
                                (!selected.includes(v.id) &&
                                  selected.length >= cap)
                              }
                              onChange={(e) =>
                                choose(
                                  e.target.checked
                                    ? [...selected, v.id]
                                    : selected.filter((x) => x !== v.id),
                                )
                              }
                            />
                          </label>
                        ))}
                      </div>
                      {!visible.length && <p>No matching contacts yet.</p>}
                    </>
                  )}
                </section>
                <section>
                  <h2>Save contacts</h2>
                  {native && (
                    <button disabled={busy} onClick={() => run(compareDevice)}>
                      Compare device contacts
                    </button>
                  )}
                  {importer(true)}
                  <small>
                    {phone.size
                      ? phone.size + " numbers excluded if matched"
                      : "Optional · compare locally"}
                  </small>
                  <label>
                    <input
                      type="checkbox"
                      checked={skip}
                      onChange={() => {
                        K(!skip);
                        choose([]);
                      }}
                    />{" "}
                    Skip previous exports
                  </label>
                  <label>
                    Name prefix
                    <input
                      value={prefix}
                      maxLength={30}
                      onChange={(e) => F(e.target.value)}
                      placeholder="UNN 026"
                    />
                  </label>
                  <small>
                    Preview · {prefix}{" "}
                    {chosen[0]?.name || available[0]?.name || "Name"}
                  </small>
                  <select
                    aria-label="File format"
                    value={fmt}
                    onChange={(e) => {
                      M(e.target.value);
                      D("");
                    }}
                  >
                    <option value="VCF">VCF · Phone contacts</option>
                    <option value="CSV">CSV · Spreadsheet</option>
                  </select>
                  <button
                    disabled={busy || !chosen.length || chosen.length > cap}
                    className="primary wide"
                    onClick={() => run(() => download())}
                  >
                    <Download />
                    Export {chosen.length} contacts
                  </button>
                  {native && (
                    <button
                      className="primary wide"
                      disabled={busy || !chosen.length || chosen.length > cap}
                      onClick={() => run(() => download(true))}
                    >
                      Save directly to phone
                    </button>
                  )}
                  {file && (
                    <a download={"GroupSave." + fmt.toLowerCase()} href={file}>
                      Download last file again
                    </a>
                  )}
                  {until ? (
                    <p>Pass ends {date(g.until_at)}</p>
                  ) : (
                    <>
                      <h3>₦900 for 7 days</h3>
                      <p>
                        Unlimited exports from this group. No automatic renewal.
                      </p>
                      {g.kind === "invite" &&
                      import.meta.env.VITE_GS_PAYMENTS === "enabled" ? (
                        <button
                          disabled={busy || !rows.length}
                          onClick={() =>
                            run(async () => {
                              const r = await payment({ gid });
                              location.assign(r.url);
                            })
                          }
                        >
                          Pay with Paystack
                        </button>
                      ) : (
                        <small>
                          Checkout unavailable · Free exports active
                        </small>
                      )}
                    </>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
