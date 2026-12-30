import type { Preview } from "@storybook/react-vite";
import { useGlobals, useEffect } from "storybook/preview-api";
import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { BrandMark } from "@/components/brand/BrandMark";
import { NativeSelect } from "@/components/ui/native-select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { siteConfig as homeHub } from "@/sites/homehub/config";

import "@fontsource-variable/lexend";
import "./preview.css";

const themeButton =
  "size-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=on]:bg-primary data-[state=on]:text-primary-foreground";

const preview: Preview = {
  parameters: {
    layout: "fullscreen",
    backgrounds: { disable: true },
  },
  initialGlobals: { site: "portal", appearance: "light" },
  decorators: [
    (Story) => {
      const [{ site, appearance }, updateGlobals] = useGlobals();
      // Menus and dialogs render in portals outside the story root.
      useEffect(() => {
        document.documentElement.classList.toggle("dark", appearance === "dark");
        return () => document.documentElement.classList.remove("dark");
      }, [appearance]);
      return (
        <div className="min-h-screen bg-background font-sans text-foreground">
          <div className="mx-auto max-w-5xl px-4 py-5 sm:px-8 sm:py-8">
            <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b pb-5">
              <div className="flex items-center gap-3 text-xl font-bold tracking-tight">
                <BrandMark className="size-10 shrink-0" />
                {site === "homehub" ? homeHub.name : "Accessible Housing Portal"}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <NativeSelect
                  aria-label="Site name"
                  value={site}
                  onChange={(event) => updateGlobals({ site: event.target.value })}
                  className="h-11 w-auto bg-card text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:text-base"
                >
                  <option value="portal">Portal</option>
                  <option value="homehub">{homeHub.name}</option>
                </NativeSelect>
                <ToggleGroup
                  aria-label="Colour theme"
                  type="single"
                  spacing={1}
                  value={appearance}
                  onValueChange={(value) => value && updateGlobals({ appearance: value })}
                  className="rounded-lg bg-muted p-1"
                >
                  <ToggleGroupItem value="light" aria-label="Light" className={themeButton}>
                    <HugeiconsIcon icon={Sun03Icon} className="size-5" aria-hidden />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="dark" aria-label="Dark" className={themeButton}>
                    <HugeiconsIcon icon={Moon02Icon} className="size-5" aria-hidden />
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            </header>
            <main>
              <Story />
            </main>
          </div>
        </div>
      );
    },
  ],
};

export default preview;
