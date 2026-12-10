import { listingSearchParamsParsers } from "@/app/listings/searchParams";
import { useQueryStates } from "nuqs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FilterButtonProps } from "@/components/filter-button/FilterButton";

const LISTING_LOCATION_PLACEHOLDER = "Search city, address, or building";

function normalizeLocationFilter(value: string) {
  const trimmedValue = value.trim();

  return trimmedValue.length > 0 ? trimmedValue : null;
}

export function useListingFilters() {
  const [filters, setFilters] = useQueryStates(listingSearchParamsParsers);
  const [locationInputValue, setLocationInputValue] = useState(filters.location ?? "");

  // Typing changes only the box. The URL's location changes on a submit, back/forward or a
  // link, never mid-word, so the box can simply follow it. Writing the URL on every keystroke
  // let late URL updates overwrite newer typing (#594).
  useEffect(() => {
    setLocationInputValue(filters.location ?? "");
  }, [filters.location]);

  const sortOptionProps = useMemo(
    () => ({
      sortOptions: [
        { value: "newest", label: "Newest" },
        { value: "oldest", label: "Oldest" },
        { value: "price_asc", label: "Price: Low to High" },
        { value: "price_desc", label: "Price: High to Low" },
      ],
      // An unknown value parses to null, which resets the sort to its default.
      onChange: async (value: string) =>
        await setFilters({ sort: listingSearchParamsParsers.sort.parse(value) }),
    }),
    [filters.sort, setFilters],
  );

  const searchInputProps = useMemo(
    () => ({
      autoComplete: "off" as const,
      placeholder: LISTING_LOCATION_PLACEHOLDER,
      type: "search" as const,
      enterKeyHint: "search" as const,
      // Before hydration the form submits natively, as `GET /listings?location=…`.
      name: "location",
      value: locationInputValue,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const nextValue = e.target.value;

        setLocationInputValue(nextValue);
        // Emptying the box (including the browser's clear button) clears the search right away.
        // An empty box can't pass through partial matches, so it needn't wait for a submit.
        // Push, as on a submit, so Back restores the previous search.
        if (nextValue === "" && (filters.location ?? null) !== null) {
          void setFilters({ location: null }, { history: "push" });
        }
      },
    }),
    [filters.location, locationInputValue, setFilters],
  );

  const searchFormProps = useMemo(
    () => ({
      role: "search" as const,
      action: "/listings",
      onSubmit: (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const location = normalizeLocationFilter(locationInputValue);

        setLocationInputValue(location ?? "");
        // nuqs pushes even when the URL wouldn't change, so the same search again would stack
        // identical history entries and Back would seem stuck.
        if (location === (filters.location ?? null)) return;
        // Push, so Back returns to the previous search.
        void setFilters({ location }, { history: "push" });
      },
    }),
    [filters.location, locationInputValue, setFilters],
  );

  const priceRangeProps = useMemo(
    () => ({
      min: filters.minPrice ?? undefined,
      max: filters.maxPrice ?? undefined,
      step: 100,
      onMinChange: async (min: number | undefined) => {
        if (min !== undefined && filters.maxPrice !== null && min > filters.maxPrice) {
          await setFilters({ minPrice: min, maxPrice: min });
          return;
        }
        await setFilters({ minPrice: min ?? null });
      },
      onMaxChange: async (max: number | undefined) => {
        if (max !== undefined && filters.minPrice !== null && max < filters.minPrice) {
          await setFilters({ maxPrice: max, minPrice: max });
          return;
        }
        await setFilters({ maxPrice: max ?? null });
      },
    }),
    [filters.minPrice, filters.maxPrice, setFilters],
  );

  const bedroomToggleProps = useMemo(
    () => ({
      title: "Bedrooms",
      value: filters.bedrooms?.toString() || undefined,
      options: [
        { value: "1", label: "1" },
        { value: "2", label: "2" },
        { value: "3", label: "3" },
        { value: "4+", label: "4+" },
      ],
      onValueChange: async (val: string) => {
        await setFilters({
          bedrooms: val === "" ? null : val,
        });
      },
    }),
    [filters.bedrooms, setFilters],
  );

  const bathroomToggleProps = useMemo(
    () => ({
      title: "Bathrooms",
      value: filters.bathrooms?.toString() || undefined,
      options: [
        { value: "1", label: "1" },
        { value: "2", label: "2" },
        { value: "3", label: "3" },
        { value: "4+", label: "4+" },
      ],
      onValueChange: async (val: string) => {
        await setFilters({
          bathrooms: val === "" ? null : val,
        });
      },
    }),
    [filters.bathrooms, setFilters],
  );

  const datePickerProps = useMemo(
    () => ({
      selected: filters.moveInDate || undefined,
      onSelect: async (d?: Date) => await setFilters({ moveInDate: d ?? null }),
      formattedText: filters.moveInDate
        ? filters.moveInDate.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })
        : "",
    }),
    [filters.moveInDate, setFilters],
  );

  const getFeatureCheckboxProps = useCallback(
    (id: string) => {
      const currentFeatures = filters.features || [];
      const isChecked = currentFeatures.includes(id);

      return {
        id: `feature-${id}`,
        checked: isChecked,
        onCheckedChange: async (checked: boolean) => {
          if (checked) {
            await setFilters({ features: [...currentFeatures, id] });
          } else {
            const nextFeatures = currentFeatures.filter((f) => f !== id);
            await setFilters({
              features: nextFeatures.length > 0 ? nextFeatures : null,
            });
          }
        },
      };
    },
    [filters.features, setFilters],
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.bedrooms) count++;
    if (filters.bathrooms) count++;
    if (filters.minPrice) count++;
    if (filters.maxPrice) count++;
    if (filters.moveInDate) count++;
    count += filters.features.length;
    return count;
  }, [
    filters.bedrooms,
    filters.bathrooms,
    filters.minPrice,
    filters.maxPrice,
    filters.moveInDate,
    filters.features.length,
  ]);

  const getFilterButtonProps = useCallback(
    (isFilterOpen: boolean, onFilterClick: () => void): FilterButtonProps => ({
      activeFilterCount,
      isFilterOpen,
      onFilterClick,
    }),
    [activeFilterCount],
  );

  const clearFilters = useCallback(async () => {
    await setFilters({
      minPrice: null,
      maxPrice: null,
      bedrooms: null,
      bathrooms: null,
      moveInDate: null,
      features: null,
    });
  }, [setFilters]);

  return {
    filters,
    activeFilterCount,
    sortOptionProps,
    searchInputProps,
    searchFormProps,
    priceRangeProps,
    bedroomToggleProps,
    bathroomToggleProps,
    datePickerProps,
    getFeatureCheckboxProps,
    getFilterButtonProps,
    clearFilters,
  };
}
