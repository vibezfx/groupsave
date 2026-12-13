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
  "Emily Carter",
  "James Wilson",
  "Olivia Bennett",
  "Daniel Brooks",
  "Grace Taylor",
  "Oliver Hayes",
];
const numbers = [
  "+44 7••• ••• 410",
  "+1 2•• ••• 0411",
  "+61 4•• ••• 412",
  "+353 8• ••• 0413",
  "+1 6•• ••• 0414",
  "+44 7••• ••• 415",
];
const scenes = [
  [
    "Weekend Market",
    "500 participants",
    "Group list",
    "500",
    "numbers to review",
  ],
  [
    "Check for duplicates",
    "500 entries",
    "New contacts",
    "400",
    "73 saved · 27 duplicates",
  ],
  [
    "Label your contacts",
    "400 selected",
    "Name preview",
    "Market",
    "added to each name",
  ],
  [
    "Your contacts are ready",
    "400 selected",
    "Ready to import",
    "400",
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
        <i>AB</i>
      </div>
      <div className="gp-head">
        <b>{title}</b>
        <span>{count}</span>
      </div>
      <div className="gp-body">
        <div className="gp-list">
          <div className="gp-row">
            <Search />
            {step === 0 ? "WhatsApp group" : "Search contacts"}
            <span>Example</span>
          </div>
          {names.map((name, i) => {
            const existing = step === 1 && (i === 1 || i === 4);
            const duplicate = step === 1 && i === 4;
            const replacement = step >= 2 && i === 1;
            const visibleName = replacement
              ? "Lucas Green"
              : duplicate
                ? names[0]
                : name;
            const number = replacement
              ? "+1 3•• ••• 0416"
              : numbers[duplicate ? 0 : i];
            return (
              <div
                key={name}
                className={"gp-row " + (existing ? "gp-skip" : "")}
              >
                <i>
                  {step === 0
                    ? "?"
                    : visibleName
                        .split(" ")
                        .map((x) => x[0])
                        .join("")}
                </i>
                <div>
                  <b>
                    {step === 0
                      ? number
                      : (step >= 2 ? "Market · " : "") + visibleName}
                  </b>
                  <small>{step === 0 ? "Unsaved number" : number}</small>
                </div>
                <span>
                  {step === 0 ? (
                    "Unsaved"
                  ) : existing ? (
                    i === 4 ? (
                      "Duplicate"
                    ) : (
                      "Already saved"
                    )
                  ) : step === 1 ? (
                    "New"
                  ) : (
                    <Check />
                  )}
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
                Weekend Market.csv
              </>
            ) : step === 1 ? (
              <>
                <Check />
                100 skipped
              </>
            ) : step === 2 ? (
              <>
                <ArrowRight />
                Market · Emily Carter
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
                "Download .VCF",
              ][step]
            }
          </strong>
        </div>
      </div>
    </div>
  );
}
