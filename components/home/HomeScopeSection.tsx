import { homeContent } from "@/sites/home";
import { siteConfig } from "@/sites/config";

/** What the service is and isn't, in two short paragraphs. */
export function HomeScopeSection() {
  return (
    <section aria-labelledby="scope-title" className="max-w-3xl">
      <h2 id="scope-title" className="text-2xl sm:text-[1.75rem]">
        What {siteConfig.name} is, and isn&apos;t
      </h2>
      <p className="mt-4 text-[1.0625rem] leading-relaxed">{homeContent.scope.is}</p>
      <p className="mt-4 text-[1.0625rem] leading-relaxed">{homeContent.scope.isNot}</p>
    </section>
  );
}
