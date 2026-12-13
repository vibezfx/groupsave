import { Header } from "./components/header";
import {
  FeatureShowcase,
  type Feature,
} from "./components/feature-showcase-01";
import { Testimonial02 } from "./components/testimonial-02";
import { Cta01 } from "./components/cta-01";
import { Footer } from "./components/footer";
import { GroupPreview } from "./components/group-preview";

const features: Feature[] = [
  {
    key: "groups",
    label: "Collect",
    heading:
      "500 people in one WhatsApp group. Still saving numbers one by one?",
    description:
      "Skip the endless tapping. Upload your group’s contact list or share one link so members can add their numbers.",
    mockup: <GroupPreview step={0} />,
  },
  {
    key: "duplicates",
    label: "Filter",
    heading: "Same person. Five groups. One contact.",
    description:
      "GroupSave removes repeated numbers. Compare your list with your phonebook and skip the people you’ve already saved.",
    mockup: <GroupPreview step={1} />,
  },
  {
    key: "names",
    label: "Name",
    heading: "Your next customer might already be in the group.",
    description:
      "When Emily calls back about an order, will you remember where you met? Add “Market” to every name in your list so you know who’s calling.",
    mockup: <GroupPreview step={2} />,
  },
  {
    key: "save",
    label: "Save",
    heading: "400 new contacts. One download.",
    description:
      "Download one VCF file, open it on your phone and confirm the import. All 400 contacts go into your phonebook together.",
    mockup: <GroupPreview step={3} />,
  },
];
const steps = [
  [
    "Start with your group",
    "Share a sign-up link in your WhatsApp group. Already have a contact list? Import a CSV or VCF file.",
  ],
  [
    "Keep only new numbers",
    "Remove duplicates, compare your phonebook and add a group label to each name.",
  ],
  [
    "Save everyone at once",
    "Choose your contacts and download a VCF for your phone or a CSV for a spreadsheet.",
  ],
];
const testimonials = [
  {
    name: "The group admin",
    initials: "01",
    title: "Collect",
    company: "One link for the group",
    quote:
      "By the time I finish saving everyone’s number, another 50 people have joined.",
  },
  {
    name: "The small business owner",
    initials: "02",
    title: "Organise",
    company: "Label contacts by group",
    quote:
      "Emily just messaged me, ‘Is it still available?’ I’m in six sales groups. Which product does she mean?",
  },
  {
    name: "The event organiser",
    initials: "03",
    title: "Filter",
    company: "Skip duplicate numbers",
    quote:
      "Half the people in this year’s group came last year. I only need the numbers I don’t have.",
  },
];
export default function Landing() {
  return (
    <>
      <Header />
      <div data-hero-region id="features">
        <FeatureShowcase features={features} autoplayDuration={9500} />
      </div>
      <section
        id="how-it-works"
        className="mx-auto max-w-page px-6 pt-20 lg:px-8"
        aria-labelledby="steps-heading"
      >
        <h2
          id="steps-heading"
          className="text-center font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          How it works
        </h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map(([title, copy], i) => (
            <li key={title} className="border-t border-border pt-5">
              <span className="text-sm font-semibold text-muted-foreground">
                Step {i + 1}
              </span>
              <h3 className="mb-2 mt-2 font-heading text-xl font-semibold tracking-tight">
                {title}
              </h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                {copy}
              </p>
            </li>
          ))}
        </ol>
      </section>
      <div id="testimonials">
        <Testimonial02 testimonials={testimonials} />
      </div>
      <Cta01
        heading="Your first 10 contacts are free every day."
        subtitle="Need the whole list? Pay ₦900 for unlimited exports from one group for seven days. No automatic renewal."
        primaryCta={{
          label: "Start saving contacts →",
          href: "/auth?signup=1",
        }}
      />
      <Footer />
    </>
  );
}
