
import { Header } from "./components/header";
import { FeatureShowcase, type Feature } from "./components/feature-showcase-01";
import { Testimonial02 } from "./components/testimonial-02";
import { Cta01 } from "./components/cta-01";
import { Footer } from "./components/footer";
import {
  DirectoryMockup,
  ProfilesMockup,
  BirthdaysMockup,
  OverviewMockup,
} from "./components/mockups";

const featureMockups: Record<string, React.ReactNode> = {
  employees: <DirectoryMockup />,
  profiles: <ProfilesMockup />,
  birthdays: <BirthdaysMockup />,
  overview: <OverviewMockup />,
};

const features: Feature[] = [
 {key:"employees",label:"Groups",heading:"Keep your group contacts in one place.",mockup:featureMockups.employees},
 {key:"profiles",label:"Contacts",heading:"Give every contact a name you’ll recognise.",mockup:featureMockups.profiles},
 {key:"birthdays",label:"Access",heading:"Unlock one group for seven days.",mockup:featureMockups.birthdays},
 {key:"overview",label:"Overview",heading:"See what you’ve saved and what’s new.",mockup:featureMockups.overview},
];
const testimonials = [
 {name:"Collect contacts",initials:"01",title:"Step 1",company:"GroupSave",quote:"Share a link in your WhatsApp group so members can add their own details."},
 {name:"Review your list",initials:"02",title:"Step 2",company:"GroupSave",quote:"Compare your phonebook and skip numbers you’ve already saved."},
 {name:"Save to your phone",initials:"03",title:"Step 3",company:"GroupSave",quote:"Add a group prefix, then download your contacts in one file."},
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
