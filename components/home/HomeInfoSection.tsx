import { LinkedText } from "@/components/home/LinkedText";
import { homeContent } from "@/sites/home";

export function HomeInfoSection() {
  return (
    <section className="grid gap-10 md:grid-cols-2">
      {homeContent.audiences.map((audience) => (
        <div key={audience.heading}>
          <h2>{audience.heading}</h2>
          <p className="mt-3 text-muted-foreground">
            <LinkedText
              text={audience.body}
              linkProps={{
                target: "_blank",
                rel: "noopener noreferrer",
                className: "underline underline-offset-4 hover:text-foreground transition-colors",
              }}
            />
          </p>
        </div>
      ))}
    </section>
  );
}
