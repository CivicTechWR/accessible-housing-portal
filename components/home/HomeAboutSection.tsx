import { LinkedText } from "@/components/home/LinkedText";
import { homeContent } from "@/sites/home";

const linkClass = "font-medium text-primary-text underline underline-offset-4";

const audienceClass = "border-t-4 border-primary pt-5 dark:border-primary-text";

export function HomeAboutSection() {
  return (
    <section aria-labelledby="about-title">
      <h2 id="about-title" className="text-[1.75rem] sm:text-4xl">
        Who it&apos;s for
      </h2>
      {/* Two audiences side by side, each under a heavy rule like a sign's header bar. */}
      <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-12">
        {homeContent.audiences.map((audience) => (
          <div key={audience.heading} className={audienceClass}>
            <h3 className="text-xl">{audience.heading}</h3>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">
              <LinkedText
                text={audience.body}
                linkProps={{ target: "_blank", rel: "noopener noreferrer", className: linkClass }}
              />
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
