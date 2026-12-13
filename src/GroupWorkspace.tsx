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
const base = native
  ? import.meta.env.VITE_GROUPSAVE_URL || ""
  : location.origin + "/";
const date = (d: string) =>
  new Date(d).toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }) + " UTC+1";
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
        <Button aria-label="Dismiss" onClick={() => say("")}>
          ×
        </Button>
      </div>
    ) : null,
  };
}
import { useAuth } from "./lib/auth/auth-provider";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Blankslate } from "./pages/overview/components/blankslate";
import { Button } from "./components/base/button";
import { Input } from "./components/ui/input";
import { Card, CardContent } from "./components/ui/card";
import "./groupsave.css";
export function Reset() {
  const [msg, set] = useState("");
  const navigate = useNavigate();
  return (
    <main className="min-h-screen flex items-center justify-center bg-muted/40">
      <Card className="w-full max-w-[420px]">
        <CardContent className="p-6">
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const { error } = await db.auth.updateUser({
                password: String(new FormData(e.currentTarget).get("password")),
              });
              if (error) set(error.message);
              else navigate("/overview", { replace: true });
            }}
          >
            <h1 className="text-2xl font-semibold">Reset password</h1>
            <Input
              type="password"
              name="password"
              placeholder="New password"
              autoComplete="new-password"
              required
              minLength={8}
            />
            <Button type="submit">Save password</Button>
            <p>{msg}</p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
const localLists = new Map<string, Person[]>();
db.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") localLists.clear();
});
export function GroupWorkspace() {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return null;
  return <Dashboard key={user.id + loc.pathname + loc.search} user={user} />;
}
function Dashboard({ user }: { user: any }) {
  const loc = useLocation(),
    navigate = useNavigate();
  const params = new URLSearchParams(loc.search),
    token = params.get("join"),
    ref = params.get("reference");
  const overview = loc.pathname === "/overview";
  const [home, H] = useState<Home>(),
    [page, P] = useState(
      overview
        ? "Overview"
        : loc.pathname === "/settings"
          ? "Settings"
          : loc.pathname === "/history"
            ? "History"
            : "Groups",
    ),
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
    [creating, C] = useState(loc.pathname === "/groups/new"),
    [stats, A] = useState(""),
    [loaded, L] = useState(false);
  const { busy, run, say, note } = useTask(),
    request = useRef(""),
    uploads = useRef(localLists);
  const g = home?.groups.find((b) => b.id === gid),
    until = g && countdown(g.until_at),
    cap = until ? 5000 : home?.left || 0;
  async function refresh() {
    H(await api("home"));
  }
  useEffect(() => {
    run(async () => {
      sessionStorage.removeItem("gsReturn");
      if (token) {
        I(await api("invite", { token }));
        return;
      }
      await refresh();
      if (ref) {
        await payment({ reference: ref });
        navigate("/groups", { replace: true });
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
        : uploads.current.get(user.id + b.id);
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
                uploads.current.set(user.id + gid, people);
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
      <main className="gs-work flex-1 overflow-auto p-4 lg:p-6">
        <div className="mx-auto max-w-5xl space-y-6 py-2">
          {note}
          {busy && <progress />}
          {token ? (
            <section className="mx-auto max-w-md">
              <Link to="/groups">My groups</Link>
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
                        placeholder="Include country code, e.g. +44…"
                      />
                    </label>
                    <label>
                      <input type="checkbox" required /> I agree to share my
                      name and number with this organiser for contact export.
                    </label>
                    <Button type="submit" disabled={busy} className="primary">
                      {invite.joined ? "Update contact" : "Share my contact"}
                    </Button>
                  </form>
                  {invite.joined && (
                    <Button
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          I(await api("leave", { token }));
                          say("Contact removed.");
                        })
                      }
                    >
                      Withdraw my contact
                    </Button>
                  )}
                </>
              )}
            </section>
          ) : !home ? (
            <Button disabled={busy} onClick={() => run(refresh)}>
              Reload groups
            </Button>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  {g && (
                    <Button
                      disabled={busy}
                      onClick={() =>
                        loc.pathname === "/groups"
                          ? nav("Groups")
                          : navigate("/groups")
                      }
                    >
                      <ChevronLeft /> All groups
                    </Button>
                  )}
                  <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight text-foreground">
                    <Users className="size-6 text-muted-foreground" />
                    {g?.title || page}
                  </h1>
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
                  <small>
                    Resets in {countdown(home.reset)} · 00:00 UTC+1
                  </small>
                </div>
              </div>
              {overview && !g && !creating && !home.groups.length ? (
                <Blankslate />
              ) : page === "History" ? (
                <section>
                  <h2>Recent exports</h2>
                  {!home.history.length && (
                    <p>Your first export will appear here.</p>
                  )}
                  {home.history.map((x, i) => (
                    <div className="gs-row" key={i}>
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
                    <Button disabled={busy} onClick={() => run(compareDevice)}>
                      Compare device contacts
                    </Button>
                  )}
                  {importer(true)}
                  {phone.size > 0 && (
                    <Button onClick={() => B(new Set())}>
                      Clear {phone.size} numbers
                    </Button>
                  )}
                  <h3>Install on iPhone</h3>
                  <p>
                    In Safari, tap Share → Add to Home Screen. To save a VCF,
                    open the download and confirm the import.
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2>{overview ? "Recent groups" : "Your lists"}</h2>
                    <Button
                      disabled={busy}
                      className="primary"
                      onClick={() =>
                        navigate(creating ? "/groups" : "/groups/new")
                      }
                    >
                      {creating ? (
                        "Cancel"
                      ) : (
                        <>
                          <Plus />
                          New group
                        </>
                      )}
                    </Button>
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
                          await open(
                            next.groups.find((b: Group) => b.id === id),
                          );
                        });
                      }}
                    >
                      <label>
                        Group name
                        <input
                          name="title"
                          maxLength={70}
                          placeholder="e.g. Global Design Summit"
                          required
                        />
                      </label>
                      <label>
                        Contact source
                        <select name="kind">
                          <option value="invite">
                            Collect with a WhatsApp share link
                          </option>
                          <option value="local">
                            Import a VCF or CSV file
                          </option>
                        </select>
                      </label>
                      <Button type="submit" className="primary" disabled={busy}>
                        Create group <ArrowRight />
                      </Button>
                    </form>
                  ) : (
                    <>
                      {!home.groups.length && (
                        <div className="py-10 text-center">
                          <Users />
                          <h3>Start your first group</h3>
                          <p>
                            Share a link for members to opt in or load an
                            authorised contact file.
                          </p>
                        </div>
                      )}
                      {(overview ? home.groups.slice(0, 5) : home.groups).map(
                        (b) => (
                          <Button
                            variant="ghost"
                            className="gs-row"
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
                          </Button>
                        ),
                      )}
                    </>
                  )}
                </section>
              ) : (
                <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
                  <section>
                    <h2>Group contacts</h2>
                    {g.kind === "invite" && native && !base ? (
                      <p>
                        Invite links become available once a public website is
                        configured.
                      </p>
                    ) : g.kind === "invite" ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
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
                          <Button
                            onClick={() =>
                              run(async () => {
                                await navigator.clipboard.writeText(link);
                                say("Link copied.");
                              })
                            }
                          >
                            <Copy />
                            Copy link
                          </Button>
                          <Button
                            disabled={busy}
                            onClick={() => run(() => open(g))}
                          >
                            Refresh
                          </Button>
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
                        <div className="flex items-center gap-2">
                          <Search />
                          <input
                            aria-label="Search contacts"
                            placeholder="Search contacts"
                            value={q}
                            onChange={(e) => Q(e.target.value)}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <small>
                            {visible.length} shown ·{" "}
                            {rows.length - available.length} skipped
                          </small>
                          <Button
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
                          </Button>
                        </div>
                        <div className="max-h-[50vh] overflow-auto">
                          {visible.map((v) => (
                            <label className="gs-row" key={v.id}>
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
                      <Button
                        disabled={busy}
                        onClick={() => run(compareDevice)}
                      >
                        Compare device contacts
                      </Button>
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
                        placeholder="Summit"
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
                    <Button
                      disabled={busy || !chosen.length || chosen.length > cap}
                      className="primary w-full"
                      onClick={() => run(() => download())}
                    >
                      <Download />
                      Export {chosen.length} contacts
                    </Button>
                    {native && (
                      <Button
                        className="primary w-full"
                        disabled={busy || !chosen.length || chosen.length > cap}
                        onClick={() => run(() => download(true))}
                      >
                        Save directly to phone
                      </Button>
                    )}
                    {file && (
                      <a
                        download={"GroupSave." + fmt.toLowerCase()}
                        href={file}
                      >
                        Download last file again
                      </a>
                    )}
                    {until ? (
                      <p>Pass ends {date(g.until_at)}</p>
                    ) : (
                      <>
                        <h3>₦900 for 7 days</h3>
                        <p>
                          Unlimited exports from this group. No automatic
                          renewal.
                        </p>
                        {g.kind === "invite" &&
                        import.meta.env.VITE_GS_PAYMENTS === "enabled" ? (
                          <Button
                            disabled={busy || !rows.length}
                            onClick={() =>
                              run(async () => {
                                const r = await payment({ gid });
                                location.assign(r.url);
                              })
                            }
                          >
                            Pay with Paystack
                          </Button>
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
        </div>
      </main>
    </>
  );
}
