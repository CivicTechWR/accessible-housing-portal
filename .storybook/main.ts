import type { StorybookConfig } from "@storybook/react-vite";

export default {
  framework: "@storybook/react-vite",
  stories: ["../components/**/*.stories.tsx"],
  viteFinal(config) {
    return {
      ...config,
      publicDir: false,
      resolve: { ...config.resolve, tsconfigPaths: true },
    };
  },
} satisfies StorybookConfig;
