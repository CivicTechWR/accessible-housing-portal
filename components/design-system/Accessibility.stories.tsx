import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AccessibilityChip,
  AccessibilityChips,
  AccessibilityMark,
  AccessibilitySection,
} from "./Accessibility";
import { PageHeader, Surface } from "./Layout";
import { features } from "./examples";

export default { title: "Accessibility" } satisfies Meta;

export const FeatureLabels: StoryObj = {
  render: () => (
    <div className="grid gap-5">
      <PageHeader
        title="Feature labels"
        description="Name specific features. A missing description tells us nothing about whether a home is accessible."
      />
      <Surface>
        <h2>One feature</h2>
        <div className="flex flex-wrap items-center gap-3">
          <AccessibilityMark />
          <AccessibilityChip icon={false}>Braille signage</AccessibilityChip>
        </div>
      </Surface>
      <Surface>
        <h2>More than two features</h2>
        <AccessibilityChips
          visible={2}
          features={[
            ...features,
            "Visual fire alarm",
            "Space for a wheelchair to turn in the bathroom",
          ]}
        />
      </Surface>
      <Surface>
        <h2>No information supplied</h2>
        <div>
          <AccessibilityChips features={[]} />
        </div>
      </Surface>
    </div>
  ),
};

export const Sections: StoryObj = {
  render: () => (
    <div className="grid gap-5">
      <PageHeader
        title="Feature groups"
        description="Use the tactile strip once at the start of an accessibility section. Other amenities have a separate heading."
      />
      <AccessibilitySection>
        <h3>Entrance</h3>
        <p className="mt-1 mb-4">The main entrance has a ramp and automatic doors.</p>
        <h3>Hearing</h3>
        <p className="mt-1">A flashing light accompanies the fire alarm in every bedroom.</p>
      </AccessibilitySection>
      <Surface>
        <h2>Other features</h2>
        <p>On-site parking and air conditioning</p>
      </Surface>
    </div>
  ),
};
