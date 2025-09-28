import React, { useState } from 'react';
import {
  Button,
  Input,
  Text,
  Stack,
  Grid,
  Container,
  Card,
  CardHeader,
  CardContent,
  CardFooter,
  Modal,
  ModalHeader,
  ModalContent,
  ModalFooter,
  Tooltip,
  useTheme,
  useBreakpoint,
  useResponsiveValue,
  Responsive,
} from '../index';

/**
 * Comprehensive usage examples for the Lucce Design System
 * This file demonstrates how to use all components and utilities
 */

export const BasicComponentsExample: React.FC = () => {
  return (
    <Container maxWidth="lg" padding="lg">
      <Stack spacing="lg">
        <Text as="h1" size="2xl" weight="bold" color="primary">
          Basic Components
        </Text>
        
        <Card variant="elevated" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              Buttons
            </Text>
          </CardHeader>
          <CardContent>
            <Stack direction="row" spacing="md" wrap>
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="tertiary">Tertiary</Button>
              <Button variant="danger">Danger</Button>
              <Button disabled>Disabled</Button>
              <Button loading>Loading</Button>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              Inputs
            </Text>
          </CardHeader>
          <CardContent>
            <Stack spacing="md">
              <Input
                label="Email"
                type="email"
                placeholder="Enter your email"
                required
              />
              <Input
                label="Password"
                type="password"
                placeholder="Enter your password"
                required
              />
              <Input
                label="Message"
                placeholder="Enter your message"
                helperText="This is a helper text"
              />
              <Input
                label="Error Input"
                error
                errorMessage="This field has an error"
                defaultValue="Invalid input"
              />
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
};

export const LayoutExamples: React.FC = () => {
  return (
    <Container maxWidth="xl" padding="lg">
      <Stack spacing="lg">
        <Text as="h1" size="2xl" weight="bold" color="primary">
          Layout Components
        </Text>

        <Card variant="elevated" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              Stack Layout
            </Text>
          </CardHeader>
          <CardContent>
            <Stack direction="row" spacing="md" align="center">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              Grid Layout
            </Text>
          </CardHeader>
          <CardContent>
            <Grid columns={3} gap="md">
              <Card variant="elevated" padding="md">
                <CardContent>
                  <Text weight="semibold">Card 1</Text>
                  <Text size="sm" color="secondary">
                    Grid item content
                  </Text>
                </CardContent>
              </Card>
              <Card variant="elevated" padding="md">
                <CardContent>
                  <Text weight="semibold">Card 2</Text>
                  <Text size="sm" color="secondary">
                    Grid item content
                  </Text>
                </CardContent>
              </Card>
              <Card variant="elevated" padding="md">
                <CardContent>
                  <Text weight="semibold">Card 3</Text>
                  <Text size="sm" color="secondary">
                    Grid item content
                  </Text>
                </CardContent>
              </Card>
            </Grid>
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
};

export const ResponsiveExamples: React.FC = () => {
  const breakpoint = useBreakpoint();
  const responsiveSize = useResponsiveValue({
    mobile: 'sm',
    tablet: 'md',
    desktop: 'lg',
  });

  return (
    <Container maxWidth="xl" padding="lg">
      <Stack spacing="lg">
        <Text as="h1" size="2xl" weight="bold" color="primary">
          Responsive Design
        </Text>

        <Card variant="elevated" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              Current Breakpoint: {breakpoint.current}
            </Text>
          </CardHeader>
          <CardContent>
            <Stack spacing="md">
              <Text>
                Mobile: {breakpoint.isMobile ? 'Yes' : 'No'} | 
                Tablet: {breakpoint.isTablet ? 'Yes' : 'No'} | 
                Desktop: {breakpoint.isDesktop ? 'Yes' : 'No'}
              </Text>
              <Button size={responsiveSize as any}>
                Responsive Button ({responsiveSize})
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              Responsive Visibility
            </Text>
          </CardHeader>
          <CardContent>
            <Stack spacing="md">
              <Responsive showOn="mobile">
                <Text color="success">This text is only visible on mobile</Text>
              </Responsive>
              <Responsive showOn="tablet">
                <Text color="info">This text is only visible on tablet</Text>
              </Responsive>
              <Responsive showOn="desktop">
                <Text color="warning">This text is only visible on desktop</Text>
              </Responsive>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
};

export const InteractiveExamples: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <Container maxWidth="lg" padding="lg">
      <Stack spacing="lg">
        <Text as="h1" size="2xl" weight="bold" color="primary">
          Interactive Components
        </Text>

        <Card variant="elevated" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              Theme Controls
            </Text>
          </CardHeader>
          <CardContent>
            <Stack direction="row" spacing="md" align="center">
              <Text>Current theme: {theme}</Text>
              <Button onClick={toggleTheme}>
                Toggle Theme
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              Modal Example
            </Text>
          </CardHeader>
          <CardContent>
            <Stack direction="row" spacing="md">
              <Button onClick={() => setIsModalOpen(true)}>
                Open Modal
              </Button>
              <Tooltip content="This is a tooltip">
                <Button variant="secondary">
                  Hover for Tooltip
                </Button>
              </Tooltip>
            </Stack>
          </CardContent>
        </Card>

        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          size="md"
        >
          <ModalHeader>
            <Text as="h3" size="lg" weight="semibold">
              Example Modal
            </Text>
          </ModalHeader>
          <ModalContent>
            <Text>
              This is an example modal with proper focus management and accessibility.
            </Text>
          </ModalContent>
          <ModalFooter>
            <Stack direction="row" spacing="sm" justify="end">
              <Button variant="tertiary" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setIsModalOpen(false)}>
                Confirm
              </Button>
            </Stack>
          </ModalFooter>
        </Modal>
      </Stack>
    </Container>
  );
};

export const AccessibilityExamples: React.FC = () => {
  return (
    <Container maxWidth="lg" padding="lg">
      <Stack spacing="lg">
        <Text as="h1" size="2xl" weight="bold" color="primary">
          Accessibility Features
        </Text>

        <Card variant="elevated" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              Focus Management
            </Text>
          </CardHeader>
          <CardContent>
            <Stack spacing="md">
              <Text>
                All interactive elements have proper focus management and keyboard navigation.
              </Text>
              <Stack direction="row" spacing="sm">
                <Button>Focusable Button 1</Button>
                <Button>Focusable Button 2</Button>
                <Button>Focusable Button 3</Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" padding="lg">
          <CardHeader>
            <Text as="h2" size="lg" weight="semibold">
              ARIA Support
            </Text>
          </CardHeader>
          <CardContent>
            <Stack spacing="md">
              <Input
                label="Accessible Input"
                aria-describedby="input-help"
                placeholder="This input has proper ARIA attributes"
              />
              <Text id="input-help" size="sm" color="secondary">
                This text is associated with the input above via aria-describedby
              </Text>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
};

export const AllExamples: React.FC = () => {
  return (
    <Stack spacing="2xl">
      <BasicComponentsExample />
      <LayoutExamples />
      <ResponsiveExamples />
      <InteractiveExamples />
      <AccessibilityExamples />
    </Stack>
  );
};
