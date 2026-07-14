---
name: Lumina Connectivity
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#3c494c'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#6c797c'
  outline-variant: '#bbc9cc'
  surface-tint: '#006876'
  primary: '#006876'
  on-primary: '#ffffff'
  primary-container: '#00bcd4'
  on-primary-container: '#004650'
  inverse-primary: '#44d8f1'
  secondary: '#005db7'
  on-secondary: '#ffffff'
  secondary-container: '#64a1ff'
  on-secondary-container: '#003670'
  tertiary: '#4955b3'
  on-tertiary: '#ffffff'
  tertiary-container: '#99a4ff'
  on-tertiary-container: '#273492'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#a1efff'
  primary-fixed-dim: '#44d8f1'
  on-primary-fixed: '#001f25'
  on-primary-fixed-variant: '#004e59'
  secondary-fixed: '#d6e3ff'
  secondary-fixed-dim: '#a9c7ff'
  on-secondary-fixed: '#001b3d'
  on-secondary-fixed-variant: '#00468c'
  tertiary-fixed: '#dfe0ff'
  tertiary-fixed-dim: '#bcc2ff'
  on-tertiary-fixed: '#000c62'
  on-tertiary-fixed-variant: '#303c9a'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
  title-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-caps:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  mono-data:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  container-padding: 24px
  gutter: 16px
  card-gap: 20px
  section-margin: 32px
---

## Brand & Style

The design system is engineered for a premium high-speed internet service provider, blending the precision of fintech interfaces with the fluid elegance of modern consumer electronics. The brand personality is efficient, reliable, and forward-looking, aiming to evoke a sense of "limitless flow" and "technological luxury."

The design style is **Corporate Modern with Glassmorphic accents**. It utilizes heavy white space, high-contrast typography, and depth-based layering to create a clear hierarchy. The visual language takes cues from Apple’s utility apps—focusing on clarity and tactile feedback—while incorporating the vibrant, data-centric aesthetics found in Stripe’s dashboard design. 

Key attributes:
- **Precision:** Mathematical alignments and consistent spacing.
- **Translucency:** Subtle backdrop blurs to denote hierarchy and modal states.
- **Vibrancy:** High-performance gradients used sparingly to highlight active states and premium features.

## Colors

The palette is centered around "Connectivity Blues." The **Primary Cyan (#00BCD4)** represents speed and light, while the **Deep Blue (#1565C0)** provides the structural weight and "fintech" stability. 

- **Primary & Secondary:** Used for brand moments and primary actions. Gradients should be used on high-intent elements like "Upgrade" or "Pay Now."
- **Backgrounds:** The primary interface background is pure white (#FFFFFF). Subtle shifts to a very light blue-grey (#F8FAFC) are used to differentiate surface levels.
- **Accents:** Indigo is reserved for deep interactive states or high-security notifications.
- **Status:** Standard semantic colors apply but are softened: Success (Emerald), Warning (Amber), and Error (Crimson), often paired with 10% opacity fills for backgrounds.

## Typography

This design system utilizes **Inter** for its neutral yet modern character, ensuring maximum legibility across data-heavy ISP screens. **Geist** is introduced for labels and technical data (IP addresses, data usage metrics) to provide a "developer-tool" precision feel.

- **Weight Usage:** Stick to 400 for long-form reading and 600 for headers. Use 700 only for Display-level hero text.
- **Contrast:** Headings should be near-black (#0F172A), while secondary body text should be a mid-grey (#64748B) to maintain a refined visual hierarchy.
- **Mobile Scale:** On mobile devices, use `headline-lg-mobile` for page titles to ensure more content is visible above the fold.

## Layout & Spacing

The layout follows a **Fluid Grid** model optimized for mobile-first consumption. 

- **The 8px Grid:** All margins and paddings must be multiples of 8. 
- **Containers:** Content is typically housed in a single-column stack on mobile with a consistent 24px side margin.
- **Horizontal Scrolling:** For secondary information like "Add-on Packages" or "Device History," use horizontal carousels that bleed to the edge of the screen to indicate further content.
- **Safe Areas:** Ensure all floating navigation elements account for the iOS Home Indicator and Android gesture bars.

## Elevation & Depth

Hierarchy is established through **Tonal Layers** and **Glassmorphism**. 

1. **Base Layer:** Pure White (#FFFFFF).
2. **Surface Layer (Cards):** Slightly elevated using a very soft, large-radius shadow (Blur: 40px, Y: 10px, Opacity: 4%, Color: #1565C0).
3. **Glass Layer (Modals/Nav):** Use a backdrop-filter (blur: 20px) with a semi-transparent white fill (rgba(255, 255, 255, 0.7)) and a 1px inner border (rgba(255, 255, 255, 0.5)) to simulate a physical glass pane.

Avoid heavy black shadows. All shadows should be tinted with a hint of the Secondary Blue to maintain the premium, "air-filled" aesthetic.

## Shapes

The shape language is characterized by **Generous Radii**, making the technical nature of an ISP feel approachable and soft.

- **Main Containers/Cards:** Use `rounded-xl` (24px to 32px) for a modern, oversized look.
- **Buttons & Inputs:** Use `rounded-lg` (16px) for a comfortable touch target.
- **Pills/Indicators:** Always use "Full" roundedness (infinity) for status pills and active indicators.
- **Visual Continuity:** If a card contains a button, the button's radius should be slightly smaller than the card's radius to create a nested, balanced appearance.

## Components

### Buttons
- **Primary:** Gradient fill (Cyan to Deep Blue), white text, 16px radius. Subtle shadow on hover/press.
- **Secondary:** Transparent background with a 1.5px border in Primary Cyan.
- **Tertiary:** Ghost style, text only with Primary Blue color.

### Cards
- **Usage:** All major modules (Current Plan, Usage Graph, Billing) must be in white cards with 24-32px radius.
- **Glass Card:** Used for "Active" status sections, featuring a subtle gradient border and backdrop blur.

### Floating Navigation
- **Style:** A centered floating dock with a backdrop blur. 
- **Active Indicator:** A pill-shaped blue gradient that slides behind the active icon, providing a tactile, fluid transition.

### Status Pills
- **Active Connection:** High-contrast Blue-to-Indigo gradient text on a 10% opacity blue background.
- **Alerts:** Soft-red background with dark-red text for billing failures or outages.

### Form Elements
- **Inputs:** Soft grey background (#F1F5F9) that transitions to a white background with a Cyan 2px border on focus.
- **Toggle Switches:** iOS-style fluidity, using the Primary Cyan for the "On" state and a soft grey for "Off."

### Progress Indicators
- **Data Rings:** Use thick strokes with rounded caps. The progress bar should use the Primary-to-Secondary gradient to represent bandwidth "flow."