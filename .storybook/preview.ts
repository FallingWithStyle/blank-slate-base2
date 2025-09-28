import type { Preview } from '@storybook/react';
import { ThemeProvider } from '../src/design-system/theme/ThemeProvider';
import { AccessibilityProvider } from '../src/design-system/accessibility/AccessibilityProvider';
import '../src/design-system/theme/ThemeProvider.css';

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
    docs: {
      toc: true,
    },
    viewport: {
      viewports: {
        mobile: {
          name: 'Mobile',
          styles: {
            width: '375px',
            height: '667px',
          },
        },
        tablet: {
          name: 'Tablet',
          styles: {
            width: '768px',
            height: '1024px',
          },
        },
        desktop: {
          name: 'Desktop',
          styles: {
            width: '1024px',
            height: '768px',
          },
        },
      },
    },
  },
  decorators: [
    (Story) => (
      <ThemeProvider>
        <AccessibilityProvider>
          <Story />
        </AccessibilityProvider>
      </ThemeProvider>
    ),
  ],
};

export default preview;
