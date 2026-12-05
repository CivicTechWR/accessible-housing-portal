import Link from "next/link";

import { privacyNotice } from "@/content/privacy-notice";
import type { PrivacyNoticeDocument, PrivacyNoticeLink } from "@/lib/privacy-notice";

const linkClassName = "font-medium text-primary-text underline underline-offset-4 break-words";

function NoticeLink({ link }: { link: PrivacyNoticeLink }) {
  if (link.href.startsWith("/")) {
    return (
      <Link href={link.href} className={linkClassName}>
        {link.text}
      </Link>
    );
  }

  const isWebLink = link.external ?? /^https?:\/\//i.test(link.href);

  return (
    <a
      href={link.href}
      {...(isWebLink ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={linkClassName}
    >
      {link.text}
    </a>
  );
}

export function PrivacyNoticeContent({
  notice = privacyNotice,
}: {
  notice?: PrivacyNoticeDocument;
}) {
  return (
    <div className="max-w-[68ch] space-y-10 text-base leading-relaxed">
      <p>{notice.introduction}</p>

      {notice.sections.map((section) => (
        <section key={section.id} id={section.id} className="space-y-5">
          <h2 className="text-[1.375rem] text-foreground">{section.title}</h2>
          {section.intro && <p>{section.intro}</p>}
          {section.paragraphs?.map((paragraph, index) => (
            <p key={`${section.id}-p-${index}`}>{paragraph}</p>
          ))}
          {section.items && section.items.length > 0 && (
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
                      <NoticeLink link={item.link} />
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
          {section.link && (
            <p>
              <NoticeLink link={section.link} />
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
