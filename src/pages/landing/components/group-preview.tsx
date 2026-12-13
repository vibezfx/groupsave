import {
  Check,
  Users,
  Download,
  Search,
  FileText,
  Copy,
  ContactRound,
  ArrowRight,
  CircleCheck,
} from "lucide-react";
import "./group-preview.css";

const names = [
  "Amaka Obi",
  "Chinedu Eze",
  "Fatima Bello",
  "Daniel Okoro",
  "Grace James",
  "Tobi Ade",
];
const scenes = [
  [
    "UNN Class of 2026",
    "1,248 contacts",
    "Group list",
    "1,248",
    "collected contacts",
  ],
  [
    "Check for duplicates",
    "1,248 contacts",
    "Phonebook check",
    "1,106",
    "new contacts",
  ],
  [
    "Name your contacts",
    "1,106 selected",
    "Name preview",
    "UNN 26",
    "contact prefix",
  ],
  [
    "Your contacts are ready",
    "1,106 selected",
    "Export complete",
    "1,106",
    "contacts in one file",
  ],
];
export function GroupPreview({ step }: { step: number }) {
  const [title, count, panel, amount, caption] = scenes[step];
  const done = step === 3;
  return (
    <div
      className="gp"
      role="img"
      aria-label={title + ". " + amount + " " + caption + ". Example group."}
    >
      <div className="gp-top">
        <b>GroupSave</b>
        <span>Overview</span>
        <strong>Groups</strong>
        <span>History</span>
        <span>Settings</span>
        <i>GV</i>
      </div>
      <div className="gp-head">
        <b>{title}</b>
        <span>{count}</span>
      </div>
      <div className="gp-body">
        <div className="gp-list">
          <div className="gp-row">
            <Search />
            Search contacts<span>Example list</span>
          </div>
          {names.map((name, i) => {
            const existing = step === 1 && (i === 1 || i === 4);
            return (
              <div
                key={name}
                className={"gp-row " + (existing ? "gp-skip" : "")}
              >
                <i>
                  {name
                    .split(" ")
                    .map((x) => x[0])
                    .join("")}
                </i>
                <div>
                  <b>
                    {step >= 2 ? "UNN 26 · " : ""}
                    {name}
                  </b>
                  <small>+234 80• ••• 041{i}</small>
                </div>
                <span>
                  {existing ? "Already saved" : step === 1 ? "New" : <Check />}
                </span>
              </div>
            );
          })}
        </div>
        <div className="gp-card">
          <div className="gp-label">
            {done ? (
              <CircleCheck />
            ) : step === 2 ? (
              <ContactRound />
            ) : step === 1 ? (
              <Copy />
            ) : (
              <Users />
            )}
            {panel}
          </div>
          <b className="gp-count">{amount}</b>
          <div>{caption}</div>
          <div className="gp-info">
            {step === 0 ? (
              <>
                <FileText />
                Class list.csv
              </>
            ) : step === 1 ? (
              <>
                <Check />
                142 skipped
              </>
            ) : step === 2 ? (
              <>
                <ArrowRight />
                UNN 26 · Amaka Obi
              </>
            ) : (
              <>
                <FileText />
                GroupSave.vcf
              </>
            )}
          </div>
          <strong>
            {done ? <Download /> : <Check />}
            {
              [
                "Review contacts",
                "Keep new numbers",
                "Apply prefix",
                "Download VCF",
              ][step]
            }
          </strong>
        </div>
      </div>
    </div>
  );
}
