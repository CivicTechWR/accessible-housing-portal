import { homeContent } from "@/sites/home";

export function HomeFeaturesSection() {
  return (
    <section aria-labelledby="features-title">
      <h2 id="features-title" className="text-[1.75rem] sm:text-4xl">
        What every listing shows
      </h2>
      <ul role="list" className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
        {homeContent.features.map((feature) => (
          <li key={feature.title} className="border-t-2 border-foreground pt-5">
            <h3 className="text-lg">{feature.title}</h3>
            <p className="mt-2 text-[1.0625rem] leading-relaxed">{feature.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
