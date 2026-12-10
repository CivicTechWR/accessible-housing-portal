import Link from "next/link";
import { cn } from "@/lib/utils";
import { communityAgreement } from "@/sites/community-agreement";
import { siteConfig } from "@/sites/config";

import { WALK_SCORE_ATTRIBUTION_URL } from "@/lib/walk-score/attribution";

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
        <div className="grid w-full max-w-5xl grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-3">
            {/* The privacy notice discloses this request to civictechwr.org. Update the
                "Footer logo" item in lib/privacy-notice.ts if the logo moves. */}
            <img
              src="https://civictechwr.org/images/logos/civictechwr_logo_black.webp"
              alt="Civic Tech WR Region"
              className="h-14 invert brightness-0"
            />
            <p className="text-xs text-primary-foreground/70 leading-relaxed">
              Our mission is to bring together people from different sectors and industries to
              actively solve issues facing our local community using design and technology.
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
          <div className="space-y-3">
            <h3 className="text-sm uppercase tracking-wider">Civic Tech WR</h3>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              <li>
                <a
                  href="https://civictechwr.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary-foreground transition-colors"
                >
                  Civic Tech WR
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.repositoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary-foreground transition-colors"
                >
                  GitHub
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-primary-foreground/20 px-6 py-4 text-xs text-primary-foreground/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <p>{siteConfig.name}</p>
          <p className="text-[11px]">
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
