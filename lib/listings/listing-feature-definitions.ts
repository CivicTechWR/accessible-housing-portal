export type ListingFeatureDefinition = {
  key: string;
  label: string;
  description: string | null;
  category: string;
  isAccessibilityFeature: boolean;
  sortOrder: number;
};
