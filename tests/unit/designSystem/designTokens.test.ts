import { designTokens, ColorTokens, TypographyTokens, SpacingTokens, BreakpointTokens } from '@/design-system/tokens';

describe('Design Tokens', () => {
  describe('Color Tokens', () => {
    it('should have complete primary color scale', () => {
      const colors: ColorTokens = designTokens.colors;
      
      expect(colors.primary).toBeDefined();
      expect(colors.primary[50]).toBe('#eff6ff');
      expect(colors.primary[100]).toBe('#dbeafe');
      expect(colors.primary[200]).toBe('#bfdbfe');
      expect(colors.primary[300]).toBe('#93c5fd');
      expect(colors.primary[400]).toBe('#60a5fa');
      expect(colors.primary[500]).toBe('#3b82f6');
      expect(colors.primary[600]).toBe('#2563eb');
      expect(colors.primary[700]).toBe('#1d4ed8');
      expect(colors.primary[800]).toBe('#1e40af');
      expect(colors.primary[900]).toBe('#1e3a8a');
    });

    it('should have semantic colors for feedback', () => {
      const colors: ColorTokens = designTokens.colors;
      
      expect(colors.semantic.success).toBe('#10b981');
      expect(colors.semantic.warning).toBe('#f59e0b');
      expect(colors.semantic.error).toBe('#ef4444');
      expect(colors.semantic.info).toBe('#3b82f6');
    });

    it('should have neutral colors including grayscale', () => {
      const colors: ColorTokens = designTokens.colors;
      
      expect(colors.neutral.white).toBe('#ffffff');
      expect(colors.neutral.black).toBe('#000000');
      expect(colors.neutral.gray).toBeDefined();
      expect(colors.neutral.gray[50]).toBe('#f9fafb');
      expect(colors.neutral.gray[900]).toBe('#111827');
    });

    it('should have dark theme color variants', () => {
      const darkColors = designTokens.themes.dark.colors;
      
      expect(darkColors.primary[500]).toBe('#60a5fa');
      expect(darkColors.neutral.background).toBe('#111827');
      expect(darkColors.neutral.surface).toBe('#1f2937');
      expect(darkColors.neutral.text.primary).toBe('#f9fafb');
    });

    it('should have high contrast theme colors', () => {
      const highContrastColors = designTokens.themes.highContrast.colors;
      
      expect(highContrastColors.primary[500]).toBe('#000000');
      expect(highContrastColors.neutral.text.primary).toBe('#000000');
      expect(highContrastColors.neutral.background).toBe('#ffffff');
    });
  });

  describe('Typography Tokens', () => {
    it('should have font family definitions', () => {
      const typography: TypographyTokens = designTokens.typography;
      
      expect(typography.fontFamily.primary).toBe('Inter, system-ui, sans-serif');
      expect(typography.fontFamily.secondary).toBe('Georgia, serif');
      expect(typography.fontFamily.mono).toBe('JetBrains Mono, monospace');
    });

    it('should have complete font size scale', () => {
      const typography: TypographyTokens = designTokens.typography;
      
      expect(typography.fontSize.xs).toBe('0.75rem');
      expect(typography.fontSize.sm).toBe('0.875rem');
      expect(typography.fontSize.base).toBe('1rem');
      expect(typography.fontSize.lg).toBe('1.125rem');
      expect(typography.fontSize.xl).toBe('1.25rem');
      expect(typography.fontSize['2xl']).toBe('1.5rem');
      expect(typography.fontSize['3xl']).toBe('1.875rem');
      expect(typography.fontSize['4xl']).toBe('2.25rem');
    });

    it('should have font weight definitions', () => {
      const typography: TypographyTokens = designTokens.typography;
      
      expect(typography.fontWeight.light).toBe(300);
      expect(typography.fontWeight.normal).toBe(400);
      expect(typography.fontWeight.medium).toBe(500);
      expect(typography.fontWeight.semibold).toBe(600);
      expect(typography.fontWeight.bold).toBe(700);
    });

    it('should have line height definitions', () => {
      const typography: TypographyTokens = designTokens.typography;
      
      expect(typography.lineHeight.tight).toBe(1.25);
      expect(typography.lineHeight.normal).toBe(1.5);
      expect(typography.lineHeight.relaxed).toBe(1.75);
    });
  });

  describe('Spacing Tokens', () => {
    it('should have consistent spacing scale', () => {
      const spacing: SpacingTokens = designTokens.spacing;
      
      expect(spacing.xs).toBe('0.25rem');
      expect(spacing.sm).toBe('0.5rem');
      expect(spacing.md).toBe('1rem');
      expect(spacing.lg).toBe('1.5rem');
      expect(spacing.xl).toBe('2rem');
      expect(spacing['2xl']).toBe('3rem');
      expect(spacing['3xl']).toBe('4rem');
      expect(spacing['4xl']).toBe('6rem');
    });
  });

  describe('Breakpoint Tokens', () => {
    it('should have responsive breakpoints', () => {
      const breakpoints: BreakpointTokens = designTokens.breakpoints;
      
      expect(breakpoints.xs).toBe('0px');
      expect(breakpoints.sm).toBe('640px');
      expect(breakpoints.md).toBe('768px');
      expect(breakpoints.lg).toBe('1024px');
      expect(breakpoints.xl).toBe('1280px');
      expect(breakpoints['2xl']).toBe('1536px');
    });
  });

  describe('Shadow Tokens', () => {
    it('should have elevation shadow definitions', () => {
      const shadows = designTokens.shadows;
      
      expect(shadows.sm).toBe('0 1px 2px 0 rgba(0, 0, 0, 0.05)');
      expect(shadows.md).toBe('0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)');
      expect(shadows.lg).toBe('0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)');
      expect(shadows.xl).toBe('0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)');
    });
  });

  describe('Border Tokens', () => {
    it('should have border radius definitions', () => {
      const borders = designTokens.borders;
      
      expect(borders.radius.sm).toBe('0.125rem');
      expect(borders.radius.md).toBe('0.375rem');
      expect(borders.radius.lg).toBe('0.5rem');
      expect(borders.radius.xl).toBe('0.75rem');
      expect(borders.radius.full).toBe('9999px');
    });

    it('should have border width definitions', () => {
      const borders = designTokens.borders;
      
      expect(borders.width.thin).toBe('1px');
      expect(borders.width.medium).toBe('2px');
      expect(borders.width.thick).toBe('4px');
    });
  });

  describe('Theme System', () => {
    it('should have light theme as default', () => {
      expect(designTokens.themes.light).toBeDefined();
      expect(designTokens.themes.light.name).toBe('light');
      expect(designTokens.themes.light.colors.neutral.background).toBe('#ffffff');
    });

    it('should have dark theme', () => {
      expect(designTokens.themes.dark).toBeDefined();
      expect(designTokens.themes.dark.name).toBe('dark');
      expect(designTokens.themes.dark.colors.neutral.background).toBe('#111827');
    });

    it('should have high contrast theme', () => {
      expect(designTokens.themes.highContrast).toBeDefined();
      expect(designTokens.themes.highContrast.name).toBe('highContrast');
      expect(designTokens.themes.highContrast.colors.primary[500]).toBe('#000000');
    });
  });
});
