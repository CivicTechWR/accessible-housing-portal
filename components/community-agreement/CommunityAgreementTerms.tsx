import Link from "next/link";

import { communityAgreement } from "@/content/community-agreement";

const linkClassName = "font-medium text-primary-text underline underline-offset-4";

type CommunityAgreementTermsProps = {
  /** The closing "By using…" line. The invite step leaves it out, since there the reader agrees
   * with explicit checkboxes instead. */
  showClosing?: boolean;
  /** The invite step opens links in a new tab, so following one keeps the reader's place. */
  openInternalLinksInNewTab?: boolean;
};

export function CommunityAgreementTerms({
  showClosing = true,
  openInternalLinksInNewTab = false,
}: CommunityAgreementTermsProps) {
  return (
    <div className="max-w-[68ch] space-y-10 text-base leading-relaxed">
      <p>{communityAgreement.introduction}</p>

      {communityAgreement.sections.map((section) => (
        <section key={section.title} className="space-y-5">
          <h2 className="text-[1.375rem] text-foreground">{section.title}</h2>
          <ul role="list" className="space-y-6">
            {section.items.map((item) => (
              <li key={item.title}>
                <span className="mb-1 block text-[1.0625rem] font-semibold text-foreground">
                  {item.title}
                </span>
                {item.body}
                {item.link && (
                  <>
                    {" "}
                    {item.link.href.startsWith("/") ? (
                      <Link
                        href={item.link.href}
                        {...(openInternalLinksInNewTab
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                        className={linkClassName}
                      >
                        {item.link.text}
                      </Link>
                    ) : (
                      <a
                        href={item.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={linkClassName}
                      >
                        {item.link.text}
                      </a>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {showClosing && (
        <p className="rounded-xl bg-muted px-5 py-4 font-medium text-foreground">
          {communityAgreement.closing}
        </p>
      )}
    </div>
  );
}
