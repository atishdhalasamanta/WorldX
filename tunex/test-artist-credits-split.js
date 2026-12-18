/**
 * Test suite for artist credit splitting functionality
 * Tests the splitArtistCredits function with various collaboration formats
 */

// Import the function (this would be imported from the actual file in a real test setup)
// For this standalone test, we'll recreate the function logic

function splitArtistCredits(artistString) {
  if (!artistString || typeof artistString !== "string") {
    return [];
  }

  const trimmed = artistString.trim();
  if (!trimmed) {
    return [];
  }

  // Split on comma first (most common separator)
  const commaSplit = trimmed.split(/,\s*/).filter(Boolean);

  const result = [];

  for (const part of commaSplit) {
    // Check if this part contains ampersand or "and" that might be a collaboration separator
    // Use regex to split on "&" or " and " (with word boundaries)
    const andSplit = part.split(/\s+&\s+|\s+and\s+/i);

    if (andSplit.length > 1) {
      // Multiple artists joined by &/and
      result.push(...andSplit.map(s => s.trim()).filter(Boolean));
    } else {
      // Single artist or name contains &/and legitimately
      result.push(part.trim());
    }
  }

  // Filter out empty strings and duplicates while preserving order
  const uniqueArtists = new Set();
  const final = [];

  for (const artist of result) {
    if (artist && !uniqueArtists.has(artist)) {
      uniqueArtists.add(artist);
      final.push(artist);
    }
  }

  return final;
}

// Test cases
const testCases = [
  {
    name: "Simple single artist",
    input: "Ez-Ez",
    expected: ["Ez-Ez"],
  },
  {
    name: "Simple single artist with spaces",
    input: "Shararat",
    expected: ["Shararat"],
  },
  {
    name: "Two artists with comma",
    input: "Artist A, Artist B",
    expected: ["Artist A", "Artist B"],
  },
  {
    name: "Two artists with ampersand",
    input: "Artist A & Artist B",
    expected: ["Artist A", "Artist B"],
  },
  {
    name: "Two artists with 'and'",
    input: "Artist A and Artist B",
    expected: ["Artist A", "Artist B"],
  },
  {
    name: "Three artists with commas",
    input: "Artist A, Artist B, Artist C",
    expected: ["Artist A", "Artist B", "Artist C"],
  },
  {
    name: "Mixed separators (comma and ampersand)",
    input: "Artist A, Artist B & Artist C",
    expected: ["Artist A", "Artist B", "Artist C"],
  },
  {
    name: "Artist name with hyphen (should not split)",
    input: "Ez-Ez",
    expected: ["Ez-Ez"],
  },
  {
    name: "Artist name with ampersand (should split)",
    input: "DJ & Producer",
    expected: ["DJ", "Producer"],
  },
  {
    name: "Empty string",
    input: "",
    expected: [],
  },
  {
    name: "Whitespace only",
    input: "   ",
    expected: [],
  },
  {
    name: "Trailing comma",
    input: "Artist A, Artist B,",
    expected: ["Artist A", "Artist B"],
  },
  {
    name: "Duplicate artists (should deduplicate)",
    input: "Artist A, Artist B, Artist A",
    expected: ["Artist A", "Artist B"],
  },
  {
    name: "Multiple spaces",
    input: "Artist A   ,   Artist B",
    expected: ["Artist A", "Artist B"],
  },
  {
    name: "Case sensitivity in 'and'",
    input: "Artist A AND Artist B",
    expected: ["Artist A", "Artist B"],
  },
  {
    name: "Mixed case 'And'",
    input: "Artist A And Artist B",
    expected: ["Artist A", "Artist B"],
  },
];

// Run tests
console.log("Running artist credit split tests...\n");

let passed = 0;
let failed = 0;

for (const testCase of testCases) {
  const result = splitArtistCredits(testCase.input);
  const passedTest = JSON.stringify(result) === JSON.stringify(testCase.expected);

  if (passedTest) {
    passed++;
    console.log(`✓ PASS: ${testCase.name}`);
  } else {
    failed++;
    console.log(`✗ FAIL: ${testCase.name}`);
    console.log(`  Input: "${testCase.input}"`);
    console.log(`  Expected: ${JSON.stringify(testCase.expected)}`);
    console.log(`  Got: ${JSON.stringify(result)}`);
  }
}

console.log(`\n${passed} passed, ${failed} failed out of ${testCases.length} tests`);

if (failed === 0) {
  console.log("\n✓ All tests passed!");
  process.exit(0);
} else {
  console.log("\n✗ Some tests failed!");
  process.exit(1);
}
