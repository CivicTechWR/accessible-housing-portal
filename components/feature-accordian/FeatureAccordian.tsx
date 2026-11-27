import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { ComponentProps } from "react";
import { LabelledCheckbox } from "../labelled-checkbox/LabelledCheckbox";
import { toSentenceCase } from "@/lib/listing-format";

export interface FilterOption {
  id: string;
  label: string;
  isAccessibilityFeature: boolean;
  type: "boolean";
}

export interface DynamicFilterGroup {
  groupId: string;
  groupLabel: string;
  options: FilterOption[];
}

export function filterFeatureGroups(groups: DynamicFilterGroup[], accessibility: boolean) {
  return groups
    .map((group) => ({
      ...group,
      options: group.options.filter((option) => option.isAccessibilityFeature === accessibility),
    }))
    .filter((group) => group.options.length > 0);
}

export interface FeatureAccordionProps {
  groups: DynamicFilterGroup[];
  getCheckboxProps: (id: string) => ComponentProps<typeof Checkbox>;
  /** Starts with every group expanded. */
  defaultOpen?: boolean;
}

export function FeatureAccordion({
  groups,
  getCheckboxProps,
  defaultOpen = false,
}: FeatureAccordionProps) {
  if (!groups || groups.length === 0) return null;

  return (
    <Accordion
      type="multiple"
      defaultValue={defaultOpen ? groups.map((group) => group.groupId) : undefined}
      className="w-full"
    >
      {groups.map((group) => (
        <AccordionItem key={group.groupId} value={group.groupId}>
          <AccordionTrigger className="text-sm font-semibold hover:no-underline">
            {toSentenceCase(group.groupLabel)}
          </AccordionTrigger>
          <AccordionContent>
            <div className="grid grid-cols-2 gap-4 pt-2">
              {group.options.map((option) => (
                <LabelledCheckbox
                  key={option.id}
                  label={toSentenceCase(option.label)}
                  {...getCheckboxProps(option.id)}
                />
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
