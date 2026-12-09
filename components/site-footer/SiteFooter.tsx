import Image from "next/image";
import Link from "next/link";
import { repositoryUrl, softwareBuilder } from "@/lib/software";
import { cn } from "@/lib/utils";
import { WALK_SCORE_ATTRIBUTION_URL } from "@/lib/walk-score/attribution";
import { communityAgreement } from "@/sites/community-agreement";
import { siteConfig } from "@/sites/config";

import civicTechWrLogo from "./civic-tech-wr-logo.webp";

const siteMap = [
  { href: "/", label: "Home" },
  { href: "/listings", label: "Browse Listings" },
  { href: "/community-agreement", label: communityAgreement.title },
  { href: "/privacy-notice", label: "Privacy Notice" },
];

export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("bg-primary text-primary-foreground", className)}>
      <div className="mx-auto flex max-w-7xl justify-center px-6 py-10">
        <div className="grid w-full max-w-5xl grid-cols-1 gap-8 sm:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-sm uppercase tracking-wider">{siteConfig.name}</h3>
            <p className="max-w-sm text-xs text-primary-foreground/70 leading-relaxed">
              {siteConfig.description}
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-sm uppercase tracking-wider">Site Map</h3>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              {siteMap.map((page) => (
                <li key={page.href}>
                  <Link
                    href={page.href}
                    className="hover:text-primary-foreground transition-colors"
                  >
                    {page.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-primary-foreground/20 px-6 py-4 text-xs">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-x-8 gap-y-3 text-center sm:flex-row sm:justify-between sm:text-left">
          {/* These two lines keep the full foreground colour. The muted footer text is below WCAG
              AA contrast on the primary colour. */}
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            {/* Decorative mark next to the written credit below, so screen readers do not announce
                Civic Tech Waterloo Region twice. */}
            <Image
              src={civicTechWrLogo}
              alt=""
              height={36}
              className="h-9 w-auto shrink-0 object-contain opacity-90"
            />
            <div className="space-y-1">
              <p>
                {siteConfig.name} is operated by{" "}
                <a
                  href={siteConfig.operator.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  {siteConfig.operator.name}
                </a>
                .
              </p>
              {/* The software's credit. It is the same on every site and is not site content. */}
              <p>
                This site runs on Accessible Housing Portal, open-source software built by{" "}
                <a
                  href={softwareBuilder.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  {softwareBuilder.name}
                </a>{" "}
                volunteers.{" "}
                <a
                  href={repositoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  Source code on GitHub
                </a>
                .
              </p>
            </div>
          </div>
          <p className="shrink-0 text-[11px] text-primary-foreground/60">
            Location scores:{" "}
            <a
              href={WALK_SCORE_ATTRIBUTION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-primary-foreground transition-colors"
            >
              Walk Score® by Redfin
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
