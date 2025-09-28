# Lucce Design System

A comprehensive, accessible, and responsive design system built for the Lucce application.

## Features

- 🎨 **Design Tokens**: Centralized design tokens for colors, typography, spacing, and more
- 🌙 **Theme System**: Light, dark, and high contrast themes with system preference detection
- ♿ **Accessibility**: WCAG 2.1 AA compliant with focus management and screen reader support
- 📱 **Responsive**: Mobile-first responsive design with breakpoint utilities
- 🧩 **Components**: Atomic design components with consistent APIs
- 🎭 **Animations**: Smooth animations with reduced motion support
- 📚 **Documentation**: Storybook integration with interactive examples

## Quick Start

```tsx
import { 
  Button, 
  Input, 
  Text, 
  Stack, 
  Container,
  ThemeProvider,
  AccessibilityProvider 
} from '@/design-system';

function App() {
  return (
    <ThemeProvider>
      <AccessibilityProvider>
        <Container maxWidth="lg" padding="lg">
          <Stack spacing="md">
            <Text as="h1" size="2xl" weight="bold">
              Welcome to Lucce
            </Text>
            <Input 
              label="Email" 
              type="email" 
              placeholder="Enter your email" 
            />
            <Button variant="primary">
              Get Started
            </Button>
          </Stack>
        </Container>
      </AccessibilityProvider>
    </ThemeProvider>
  );
}
```

## Components

### Layout Components

- **Container**: Responsive container with max-width and padding
- **Stack**: Flexible layout component with direction and spacing
- **Grid**: CSS Grid-based layout system
- **Card**: Elevation-based card component

### Form Components

- **Button**: Versatile button with variants and states
- **Input**: Accessible input with validation and error states
- **Text**: Flexible typography component

### Overlay Components

- **Modal**: Accessible modal with focus trap
- **Tooltip**: Contextual tooltip with positioning

## Design Tokens

The design system uses CSS custom properties for all design tokens:

```css
/* Colors */
--color-primary-500: #3b82f6;
--color-neutral-text-primary: #111827;

/* Typography */
--font-size-base: 1rem;
--font-weight-medium: 500;

/* Spacing */
--spacing-md: 1rem;
--spacing-lg: 1.5rem;

/* Animations */
--animation-duration-normal: 300ms;
--animation-easing-ease: ease;
```

## Theming

### Theme Provider

Wrap your application with the ThemeProvider:

```tsx
import { ThemeProvider } from '@/design-system';

function App() {
  return (
    <ThemeProvider defaultTheme="light">
      {/* Your app */}
    </ThemeProvider>
  );
}
```

### Theme Switching

```tsx
import { useTheme } from '@/design-system';

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  
  return (
    <Button onClick={toggleTheme}>
      Current theme: {theme}
    </Button>
  );
}
```

### Available Themes

- `light`: Default light theme
- `dark`: Dark theme with inverted colors
- `highContrast`: High contrast theme for accessibility

## Responsive Design

### Breakpoint Hook

```tsx
import { useBreakpoint } from '@/design-system';

function ResponsiveComponent() {
  const { isMobile, isTablet, isDesktop } = useBreakpoint();
  
  return (
    <div>
      {isMobile && <MobileView />}
      {isTablet && <TabletView />}
      {isDesktop && <DesktopView />}
    </div>
  );
}
```

### Responsive Values

```tsx
import { useResponsiveValue } from '@/design-system';

function ResponsiveButton() {
  const size = useResponsiveValue({
    mobile: 'sm',
    tablet: 'md',
    desktop: 'lg',
  });
  
  return <Button size={size}>Responsive Button</Button>;
}
```

### Responsive Component

```tsx
import { Responsive } from '@/design-system';

function ConditionalContent() {
  return (
    <div>
      <Responsive showOn="mobile">
        <MobileMenu />
      </Responsive>
      <Responsive showOn="desktop">
        <DesktopMenu />
      </Responsive>
    </div>
  );
}
```

## Accessibility

### Focus Management

The design system includes comprehensive focus management:

```tsx
import { useFocusManager } from '@/design-system';

function Modal() {
  const { trapFocus, restoreFocus } = useFocusManager();
  
  useEffect(() => {
    const cleanup = trapFocus(modalRef.current);
    return cleanup;
  }, []);
}
```

### Keyboard Navigation

```tsx
import { useKeyboardNavigation } from '@/design-system';

function CustomComponent() {
  const { handleKeyDown } = useKeyboardNavigation({
    onEnter: () => console.log('Enter pressed'),
    onEscape: () => console.log('Escape pressed'),
  });
  
  return <div onKeyDown={handleKeyDown}>Custom Component</div>;
}
```

## Animation System

### Animation Tokens

```css
/* Duration */
--animation-duration-fast: 150ms;
--animation-duration-normal: 300ms;
--animation-duration-slow: 500ms;

/* Easing */
--animation-easing-ease: ease;
--animation-easing-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);
--animation-easing-elastic: cubic-bezier(0.175, 0.885, 0.32, 1.275);
```

### Using Animations

```tsx
// CSS classes with animation tokens
<div className="transition-normal hover:scale-105">
  Animated element
</div>
```

## Utility Classes

The design system includes utility classes for common patterns:

```tsx
// Spacing
<div className="padding-lg margin-md">Content</div>

// Typography
<h1 className="text-2xl font-bold text-primary">Heading</h1>

// Layout
<div className="flex items-center justify-between">
  <span>Left</span>
  <span>Right</span>
</div>

// Responsive
<div className="mobile-hidden desktop-block">
  Desktop only content
</div>
```

## Testing

### Component Testing

```tsx
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@/design-system';

const TestWrapper = ({ children }) => (
  <ThemeProvider>{children}</ThemeProvider>
);

test('renders button', () => {
  render(<Button>Click me</Button>, { wrapper: TestWrapper });
  expect(screen.getByRole('button')).toBeInTheDocument();
});
```

### Accessibility Testing

```tsx
import { axe, toHaveNoViolations } from 'jest-axe';

test('should not have accessibility violations', async () => {
  const { container } = render(<Button>Click me</Button>, { wrapper: TestWrapper });
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

## Storybook

View all components and examples in Storybook:

```bash
npm run storybook
```

## Best Practices

### Component Composition

```tsx
// Good: Compose components
<Card variant="elevated" padding="lg">
  <CardHeader>
    <Text as="h2" size="lg" weight="semibold">
      Card Title
    </Text>
  </CardHeader>
  <CardContent>
    <Stack spacing="md">
      <Text>Card content goes here</Text>
      <Button variant="primary">Action</Button>
    </Stack>
  </CardContent>
</Card>
```

### Responsive Design

```tsx
// Good: Use responsive utilities
<Stack 
  direction={{ mobile: 'column', desktop: 'row' }}
  spacing={{ mobile: 'sm', desktop: 'lg' }}
>
  <div>Content 1</div>
  <div>Content 2</div>
</Stack>
```

### Accessibility

```tsx
// Good: Provide proper labels and descriptions
<Input
  label="Email Address"
  type="email"
  aria-describedby="email-help"
  required
/>
<Text id="email-help" size="sm" color="secondary">
  We'll never share your email
</Text>
```

## Contributing

When adding new components:

1. Follow the BEM naming convention for CSS classes
2. Include comprehensive TypeScript types
3. Add accessibility features (ARIA, keyboard navigation)
4. Include responsive behavior
5. Write tests for all functionality
6. Add Storybook stories with examples
7. Update this documentation

## License

This design system is part of the Lucce application and follows the same license terms.
