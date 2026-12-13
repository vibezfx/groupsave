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
    heading: "1,248 contacts. Save them one by one?",
    mockup: <GroupPreview step={0} />,
  },
  {
    key: "duplicates",
    label: "Filter",
    heading: "Skip the numbers you’ve already saved.",
    mockup: <GroupPreview step={1} />,
  },
  {
    key: "names",
    label: "Name",
    heading: "Know which Emily is calling.",
    mockup: <GroupPreview step={2} />,
  },
  {
    key: "save",
    label: "Save",
    heading: "Hundreds of contacts. One VCF download.",
    mockup: <GroupPreview step={3} />,
  },
];
const testimonials = [
  {
    name: "The event organiser",
    initials: "01",
    title: "Collect",
    company: "One link for every attendee",
    quote:
      "You sent me your number yesterday. Now it’s 300 messages up the group chat.",
  },
  {
    name: "The group admin",
    initials: "02",
    title: "Filter",
    company: "Skip numbers already saved",
    quote:
      "We’re in four groups together. How did I end up saving you four times?",
  },
  {
    name: "The shop owner",
    initials: "03",
    title: "Name",
    company: "Add a group prefix",
    quote: "I’ve saved three people as Emily. Which one ordered the blue bag?",
  },
];
export default function Landing() {
  return (
    <>
      <Header />
      <div data-hero-region id="features">
        <FeatureShowcase features={features} />
      </div>
      <div id="testimonials">
        <Testimonial02 testimonials={testimonials} />
      </div>
      <Cta01
        heading="Save 10 contacts free every day."
        subtitle="₦900 unlocks unlimited exports from one group for seven days. No automatic renewal."
        primaryCta={{ label: "Get started →", href: "/auth?signup=1" }}
      />
      <Footer />
    </>
  );
}
