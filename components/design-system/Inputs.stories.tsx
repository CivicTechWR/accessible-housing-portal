import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckField, RadioField, SelectField, SwitchField, TextField } from "./Fields";
import { PageHeader, Surface } from "./Layout";

export default { title: "Inputs" } satisfies Meta;

export const TextAndSelect: StoryObj = {
  name: "Text and selection",
  render: () => (
    <div className="grid gap-5">
      <PageHeader
        title="Text and selection"
        description="Keep the label visible when the field has a value. Put the units in the label and an example in the hint."
      />
      <Surface>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Building name"
            placeholder="Maple Court Apartments"
            hint="Use the name tenants know."
          />
          <SelectField label="Bedrooms" defaultValue="1">
            <option value="0">Studio</option>
            <option value="1">1 bedroom</option>
            <option value="2">2 bedrooms</option>
            <option value="3">3 bedrooms</option>
          </SelectField>
          <TextField label="Monthly rent in dollars" defaultValue="1450" inputMode="numeric" />
          <TextField
            label="Listing ID"
            defaultValue="AH-024"
            disabled
            hint="Assigned when the draft is created."
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="directions" className="text-label">
            Directions to the entrance
          </Label>
          <Textarea
            id="directions"
            defaultValue="Follow the ramp on the left side of the building."
          />
        </div>
      </Surface>
    </div>
  ),
};

function ChoiceExamples() {
  const [showEmail, setShowEmail] = useState(false);
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Choices"
        description="Select one building type, check any utilities that apply and try changing the visibility of a contact address."
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Surface>
          <RadioField
            label="Building type"
            defaultValue="apartment"
            options={[
              { value: "apartment", label: "Apartment" },
              { value: "townhouse", label: "Townhouse" },
              { value: "house", label: "Detached house" },
            ]}
          />
        </Surface>
        <Surface>
          <fieldset>
            <legend className="mb-1 text-label font-medium">Utilities included</legend>
            <CheckField label="Water" defaultChecked />
            <CheckField label="Heat" />
            <CheckField label="Electricity" />
          </fieldset>
        </Surface>
      </div>
      <Surface>
        <SwitchField
          label="Show contact email"
          checked={showEmail}
          onCheckedChange={setShowEmail}
        />
        <p role="status" className="text-muted-foreground">
          {showEmail ? "Contact leasing@example.org" : "Contact email hidden"}
        </p>
      </Surface>
    </div>
  );
}

export const Choices: StoryObj = { render: () => <ChoiceExamples /> };
