import { LinkedText } from "@/components/home/LinkedText";
import { siteConfig } from "@/sites/config";
import { homeContent } from "@/sites/home";

const { about } = homeContent;

export function HomeAboutSection() {
  return (
    <section className="max-w-3xl text-muted-foreground">
      <p>
        <strong className="text-foreground">{siteConfig.name}</strong>{" "}
        <LinkedText
          text={about.paragraph}
          linkProps={{ className: "text-primary-text underline underline-offset-4" }}
        />
      </p>
      <p className="mt-4">{about.aimsIntro}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {about.aims.map((aim) => (
          <li key={aim}>{aim}</li>
        ))}
      </ul>
    </section>
  );
}
