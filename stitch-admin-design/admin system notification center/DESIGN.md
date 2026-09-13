---
name: Safe Visual Identity
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#43474f'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#747780'
  outline-variant: '#c4c6d0'
  surface-tint: '#415f8f'
  primary: '#001430'
  on-primary: '#ffffff'
  primary-container: '#002855'
  on-primary-container: '#7490c3'
  inverse-primary: '#aac7fd'
  secondary: '#595f66'
  on-secondary: '#ffffff'
  secondary-container: '#dde3eb'
  on-secondary-container: '#5f656c'
  tertiary: '#280b00'
  on-tertiary: '#ffffff'
  tertiary-container: '#491a00'
  on-tertiary-container: '#c77e59'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d6e3ff'
  primary-fixed-dim: '#aac7fd'
  on-primary-fixed: '#001b3d'
  on-primary-fixed-variant: '#284775'
  secondary-fixed: '#dde3eb'
  secondary-fixed-dim: '#c1c7cf'
  on-secondary-fixed: '#161c22'
  on-secondary-fixed-variant: '#41474e'
  tertiary-fixed: '#ffdbcb'
  tertiary-fixed-dim: '#ffb692'
  on-tertiary-fixed: '#341100'
  on-tertiary-fixed-variant: '#703718'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-lg:
    fontFamily: Montserrat
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Montserrat
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.3'
  headline-md:
    fontFamily: Montserrat
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.4'
  headline-sm:
    fontFamily: Montserrat
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  2xl: 64px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 48px
---

## Brand & Style

The design system is engineered to project **Stability, Integrity, and Institutional Trust**. As a platform for Legal Aid and Pro Bono Case Management, the visual language must bridge the gap between the gravity of the legal profession and the accessibility required by citizens seeking justice.

The aesthetic follows a **Corporate / Modern** approach, characterized by structural rigor and high-trust signals. We utilize a "Safe" visual identity that avoids fleeting trends in favor of a timeless, dependable interface. This is achieved through a structured grid, substantial whitespace to reduce cognitive load during complex legal filings, and a conservative color palette that mirrors official governmental and legal institutions. The emotional response should be one of calm assurance and professional reliability.

## Colors

The palette is anchored by **Deep Navy Blue (#002855)**, a color traditionally associated with legal authority, wisdom, and the "Scale of Justice." 

- **Primary:** Deep Navy is used for global navigation, headers, and primary action buttons to establish an immediate sense of officiality.
- **Secondary/Neutral:** We utilize a range of cool grays (Slate) to provide structure without creating visual noise. Backgrounds are kept in a very light off-white to reduce eye strain during long reading sessions.
- **Accent:** A brighter, professional blue is reserved for interactive elements that are not primary actions, such as text links, active tab states, and icons.
- **Success/Error:** Traditional semantic colors (Emerald and Rose) are desaturated to maintain the professional tone while providing clear status feedback for case filings.

## Typography

This design system employs a dual-font strategy to balance authority with legibility. 

**Montserrat** is used for headlines. Its geometric, bold nature provides a confident, modern, and energetic presence that commands attention and implies strength.

**Inter** is used for all body copy, forms, and data tables. Chosen for its exceptional legibility and neutral, systematic tone, it ensures that complex legal text is easily digestible for both lawyers and citizens.

**Scale Adjustments:** 
- For mobile, `display-lg` should scale down to `32px` to ensure text does not break awkwardly. 
- Legal documents and case descriptions should prioritize `body-lg` for enhanced readability.

## Layout & Spacing

The layout philosophy follows a **Fixed-Fluid Hybrid Grid**. On desktop, content is contained within a 1280px max-width container to ensure line lengths for legal text remain optimal.

- **Grid:** A 12-column grid is used for desktop (72px columns, 24px gutters). For tablet, this shifts to an 8-column grid, and for mobile, a 4-column fluid grid.
- **Rhythm:** We use an 8px baseline grid. All margins and paddings must be multiples of 4px or 8px to maintain a rhythmic visual structure.
- **Vertical Spacing:** Generous vertical padding (`xl` or `2xl`) is used between major sections to emphasize a sense of "breathing room" and transparency, avoiding the cluttered look of older legacy legal software.

## Elevation & Depth

This design system uses **Tonal Layers** and **Ambient Shadows** to establish hierarchy.

- **Surface Levels:** The base background is `$background_color_hex`. Content "Cards" and "Containers" use `$surface_color_hex`.
- **Shadows:** We avoid heavy, black shadows. Instead, we use low-opacity, tinted shadows (Primary Navy mixed with 4% Alpha) to create a subtle lift.
  - *Level 1 (Cards):* 0px 2px 4px rgba(0, 40, 85, 0.05).
  - *Level 2 (Dropdowns/Modals):* 0px 10px 24px rgba(0, 40, 85, 0.1).
- **Outlines:** In form-heavy views, we prefer 1px borders in `$secondary_color_hex` over shadows to maintain a clean, document-like feel that mimics traditional legal paperwork.

## Shapes

The shape language is defined by **Roundedness Level 2**. 

- **Standard Elements:** Buttons, Input Fields, and Chips use a `0.5rem` (8px) radius. This provides a "soft" professional feel—modern enough to be accessible, but structured enough to remain serious.
- **Containers:** Large cards and modal overlays use `rounded-lg` (16px) to define major content areas.
- **Iconography:** Icons should be housed in square containers with the same 8px radius or be rendered as "Pill-shaped" when used for status indicators (e.g., "Case Active").

## Components

- **Buttons:** Primary buttons are solid Deep Navy with white text. Secondary buttons use a transparent background with a 1px Navy border. Hover states should involve a subtle shift to the Accent Blue.
- **Input Fields:** Use a 1px border (`#E2E8F0`). On focus, the border shifts to the Primary Navy with a 2px soft outer glow. Labels always sit above the field in `label-md` for maximum clarity.
- **Cards:** Used for case summaries. Cards must feature a "Header Strip" in a light tint of the primary color to categorize the case type.
- **Chips/Badges:** Use for case status (e.g., "Pending," "Hearing Scheduled"). These use desaturated background tints with high-contrast text for accessibility.
- **Data Tables:** Legal case management relies on data. Tables should have no vertical borders, only horizontal dividers, with the header row using a light gray background and Montserrat Bold for titles.
- **Navigation:** The Top Navigation Bar remains sticky and uses the Primary Navy color to act as a constant anchor of authority for the user.