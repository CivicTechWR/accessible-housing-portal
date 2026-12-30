import type { StorybookConfig } from "@storybook/react-vite";

export default {
  framework: "@storybook/react-vite",
  staticDirs: [{ from: "./images", to: "/images" }],
  stories: ["../components/**/*.stories.tsx"],
  storySorts: [
    {
      order: [
        "Overview",
        "Foundations",
        "Actions",
        "Inputs",
        "Feedback",
        "Accessibility",
        "Layout",
        "Patterns",
      ],
    },
  ],
  viteFinal(config) {
    return {
      ...config,
      publicDir: false,
      resolve: { ...config.resolve, tsconfigPaths: true },
    };
  },
} satisfies StorybookConfig;
