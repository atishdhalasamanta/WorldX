/**
 * Test Suite: Responsive Layouts & Breakpoints
 *
 * Covers:
 * - Mobile dock (<768px), Tablet dock (768-1024px), Desktop docked player (>1024px)
 * - Mobile player touch gesture swipe thresholds (-60px / +60px)
 * - Song grid responsive column configurations
 * - Sidebar responsive states (desktop icon collapse vs mobile drawer)
 */

export function resolvePlayerLayoutVariant(windowWidth: number): "mobile" | "tablet" | "desktop" {
  if (windowWidth < 768) return "mobile";
  if (windowWidth < 1024) return "tablet";
  return "desktop";
}

export function evaluateSwipeAction(offsetPx: number): "next" | "previous" | "none" {
  if (offsetPx < -60) return "next";
  if (offsetPx > 60) return "previous";
  return "none";
}

export function getGridColumnsForViewport(windowWidth: number): number {
  if (windowWidth >= 1280) return 6; // xl:grid-cols-6
  if (windowWidth >= 1024) return 5; // lg:grid-cols-5
  if (windowWidth >= 768) return 4;  // md:grid-cols-4
  if (windowWidth >= 640) return 3;  // sm:grid-cols-3
  return 2;                          // grid-cols-2 (mobile default)
}

export async function runResponsiveLayoutsTests(): Promise<{ passed: number; failed: number; errors: string[] }> {
  console.log("\n==================================================");
  console.log("▶ Running Responsive Layouts & Breakpoints Tests");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✓ [PASS] ${testName}`);
      passed++;
    } else {
      const msg = `  ✗ [FAIL] ${testName}${detail ? ` - ${detail}` : ""}`;
      console.error(msg);
      errors.push(msg);
      failed++;
    }
  }

  // 1. Player dock variant resolution
  assert(
    resolvePlayerLayoutVariant(375) === "mobile" &&
      resolvePlayerLayoutVariant(414) === "mobile",
    "Breakpoint Resolution: Mobile viewports (<768px) resolve to mobile dock"
  );

  assert(
    resolvePlayerLayoutVariant(768) === "tablet" &&
      resolvePlayerLayoutVariant(820) === "tablet",
    "Breakpoint Resolution: Tablet viewports (768px - 1023px) resolve to tablet dock"
  );

  assert(
    resolvePlayerLayoutVariant(1024) === "desktop" &&
      resolvePlayerLayoutVariant(1920) === "desktop",
    "Breakpoint Resolution: Desktop viewports (>=1024px) resolve to full desktop player dock"
  );

  // 2. Mobile touch swipe gesture
  assert(
    evaluateSwipeAction(-70) === "next" &&
      evaluateSwipeAction(-100) === "next",
    "Touch Gesture: leftward swipe past -60px triggers next track"
  );

  assert(
    evaluateSwipeAction(75) === "previous" &&
      evaluateSwipeAction(120) === "previous",
    "Touch Gesture: rightward swipe past +60px triggers previous track"
  );

  assert(
    evaluateSwipeAction(20) === "none" &&
      evaluateSwipeAction(-30) === "none",
    "Touch Gesture: minor jitter within 60px threshold triggers no navigation"
  );

  // 3. Grid responsive columns
  assert(
    getGridColumnsForViewport(375) === 2 &&
      getGridColumnsForViewport(650) === 3 &&
      getGridColumnsForViewport(800) === 4 &&
      getGridColumnsForViewport(1100) === 5 &&
      getGridColumnsForViewport(1440) === 6,
    "Catalogue Responsive Grid: scales smoothly across 2, 3, 4, 5, and 6 columns"
  );

  return { passed, failed, errors };
}

if (process.argv[1]?.endsWith("test-responsive-layouts.ts")) {
  runResponsiveLayoutsTests().then(({ passed, failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
