// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require("fs");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require("path");

const dir = "src/app/admin/content";

const filesThatNeedTextarea = [
  "ai-recommendations/page.tsx",
  "community-picks/page.tsx",
  "creator-spotlight/page.tsx",
  "daily-journeys/page.tsx",
  "explore-collections/page.tsx",
  "explore-sections/page.tsx",
  "music-universe/page.tsx",
  "rising-stars/page.tsx"
];

const allFiles = [
  ["ai-recommendations/page.tsx", "ai_recommendations"],
  ["community-picks/page.tsx", "community_picks"],
  ["creator-spotlight/page.tsx", "creator_spotlight"],
  ["daily-journeys/page.tsx", "daily_journeys"],
  ["explore-collections/page.tsx", "explore_collections"],
  ["explore-sections/page.tsx", "explore_sections"],
  ["homepage-sections/page.tsx", "homepage_sections"],
  ["music-universe/page.tsx", "music_universe_categories"],
  ["rising-stars/page.tsx", "rising_stars"],
  ["story-cards/page.tsx", "story_cards"],
  ["tunex-originals/page.tsx", "tunex_originals"]
];

for (const [relPath] of allFiles) {
  const fullPath = path.join(dir, relPath);
  let content = fs.readFileSync(fullPath, "utf8");

  // 1. Restore Textarea import where needed
  if (filesThatNeedTextarea.includes(relPath)) {
    if (!content.includes('import { Textarea } from "@/components/ui/textarea";')) {
      content = content.replace(
        'import { Switch } from "@/components/ui/switch";',
        'import { Switch } from "@/components/ui/switch";\nimport { Textarea } from "@/components/ui/textarea";'
      );
    }
  }

  // 2. Fix ImageIcon - try different formats
  // Check if ImageIcon still exists in the file
  if (content.includes("ImageIcon,")) {
    // Remove the line containing ImageIcon
    content = content.replace(/^[ \t]*ImageIcon,\n/gm, "");
    content = content.replace(/\n[ \t]*ImageIcon,/g, "");
  }

  // 3. Fix X unused in ai-recommendations
  if (relPath === "ai-recommendations/page.tsx") {
    if (content.includes("   X,")) {
      content = content.replace(/[ \t]*X,\n[ \t]*Calendar,/g, "   Calendar,");
    }
    if (content.includes("   X,\n")) {
      // Only remove if X is in the lucide-react imports and not used elsewhere
      content = content.replace(/[ \t]*X,\n/g, "");
    }
  }

  fs.writeFileSync(fullPath, content);
  console.log("Fixed imports:", relPath);
}
