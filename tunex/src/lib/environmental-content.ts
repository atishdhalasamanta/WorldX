export type TimePeriod = "morning" | "afternoon" | "evening" | "night";

export interface EnvironmentalAction {
  period: TimePeriod;
  greeting: string;
  title: string;
  description: string;
  icon: string;
  accent: "green" | "blue" | "amber" | "cyan" | "teal" | "indigo" | "rose";
  category: EnvironmentalCategory;
  impact: string;
  fact: string;
}

export type EnvironmentalCategory =
  | "trees"
  | "forests"
  | "plants"
  | "flowers"
  | "fruit"
  | "water"
  | "oceans"
  | "marine-animals"
  | "animals"
  | "birds"
  | "reptiles"
  | "insects"
  | "habitats"
  | "air"
  | "pollution"
  | "waste"
  | "climate"
  | "clean-energy"
  | "mountains"
  | "biodiversity"
  | "green-cities";

interface ActionTemplate {
  icon: string;
  accent: EnvironmentalAction["accent"];
  category: EnvironmentalCategory;
  title: string;
  description: string;
  impact: string;
  fact: string;
}

const MORNING_ACTIONS: ActionTemplate[] = [
  {
    icon: "TreePine",
    accent: "green",
    category: "trees",
    title: "Plant a Tree Today",
    description: "A single tree produces enough oxygen for two people and absorbs 48 pounds of CO₂ per year.",
    impact: "One mature tree can lift up to 10,000 gallons of water from the ground and release it into the air.",
    fact: "Trees are called the 'lungs of the Earth' — they produce roughly 28% of the planet's oxygen.",
  },
  {
    icon: "Trees",
    accent: "green",
    category: "forests",
    title: "Protect Our Forests",
    description: "Forests cover one-third of Earth's land and provide habitat for 80% of terrestrial species.",
    impact: "Tropical forests store about 250 billion tons of carbon — halting deforestation prevents massive CO₂ release.",
    fact: "The Amazon rainforest produces 20% of the world's oxygen and is known as the 'lungs of our planet'.",
  },
  {
    icon: "Sprout",
    accent: "green",
    category: "plants",
    title: "Nurture Native Plants",
    description: "Native plants require less water and care, supporting local ecosystems and pollinators.",
    impact: "Native plant gardens reduce water usage by up to 70% compared to non-native landscaping.",
    fact: "Over 40% of plant species are threatened with extinction — choosing natives helps reverse this trend.",
  },
  {
    icon: "Flower",
    accent: "green",
    category: "flowers",
    title: "Support Pollinator Flowers",
    description: "Planting native flowers supports bees, butterflies, and hummingbirds critical to food production.",
    impact: "One square meter of wildflower meadow can support up to 200 bee colonies.",
    fact: "One-third of all food on our plates depends on pollinators like bees, butterflies, and birds.",
  },
  {
    icon: "Apple",
    accent: "green",
    category: "fruit",
    title: "Grow Local Fruit",
    description: "Growing fruit locally reduces transport emissions and gives you fresh, pesticide-free produce.",
    impact: "A fruit tree can yield 100-200 pounds of fruit annually, feeding a family for months.",
    fact: "The average fruit travels 1,500 miles to reach your plate — growing locally cuts that to zero.",
  },
  {
    icon: "Sun",
    accent: "amber",
    category: "clean-energy",
    title: "Embrace Solar Energy",
    description: "Solar panels generate clean electricity without greenhouse gases or water consumption.",
    impact: "One solar panel array can offset 3,000 tons of CO₂ over its 25-year lifetime.",
    fact: "The sun delivers more energy to Earth in one hour than the world uses in an entire year.",
  },
  {
    icon: "Wind",
    accent: "cyan",
    category: "air",
    title: "Improve Air Quality",
    description: "Trees and plants naturally filter pollutants like NO₂, PM2.5, and ozone from the air.",
    impact: "Urban trees can reduce particulate matter by up to 7.5% in a 1,000-foot radius.",
    fact: "A single tree can transpire 100 gallons of water per day, adding natural humidity to the air.",
  },
  {
    icon: "Mountain",
    accent: "indigo",
    category: "mountains",
    title: "Protect Mountain Ecosystems",
    description: "Mountain regions provide freshwater for over half the world's population.",
    impact: "Healthy mountain ecosystems regulate water flow and prevent landslides and floods.",
    fact: "Mountains store 60-80% of Earth's freshwater in glaciers and snowpack.",
  },
];

const AFTERNOON_ACTIONS: ActionTemplate[] = [
  {
    icon: "Droplets",
    accent: "blue",
    category: "water",
    title: "Conserve Water",
    description: "Fixing a leaky faucet saves 3,000 gallons per year — a shower upgrade saves 800 gallons per month.",
    impact: "Low-flow fixtures can reduce water usage by 20-30% without sacrificing performance.",
    fact: "It takes 1,825 gallons of water to produce one pound of beef — go easy on meat.",
  },
  {
    icon: "Waves",
    accent: "blue",
    category: "oceans",
    title: "Protect Our Oceans",
    description: "Oceans produce over 50% of Earth's oxygen and absorb 30% of human-caused CO₂ emissions.",
    impact: "Every year, 8 million tons of plastic enter our oceans — reducing single-use cuts this drastically.",
    fact: "Coral reefs cover less than 1% of the ocean floor but support 25% of all marine life.",
  },
  {
    icon: "Fish",
    accent: "blue",
    category: "marine-animals",
    title: "Safeguard Marine Life",
    description: "Choose sustainable seafood to reduce overfishing and protect marine food chains.",
    impact: "Sustainable fishing practices have helped bluefin tuna populations recover by 30% since 2017.",
    fact: "Over 90% of fish stocks are fully fished or overfished — your choices directly impact their future.",
  },
  {
    icon: "PawPrint",
    accent: "amber",
    category: "animals",
    title: "Protect Wildlife",
    description: "Wildlife populations have declined 68% in the past 50 years — every habitat matters.",
    impact: "Creating wildlife corridors can increase animal populations by up to 40% in fragmented landscapes.",
    fact: "There are now fewer wild animals on Earth (by biomass) than humans and our livestock.",
  },
  {
    icon: "Globe",
    accent: "teal",
    category: "biodiversity",
    title: "Preserve Biodiversity",
    description: "Biodiversity loss threatens food security, medicine, and ecosystem stability for future generations.",
    impact: "Ecosystems with higher biodiversity are 200-300% more resilient to climate extremes.",
    fact: "Scientists estimate 8.7 million eukaryotic species exist on Earth — we've only described 1 million.",
  },
  {
    icon: "Leaf",
    accent: "green",
    category: "habitats",
    title: "Restore Habitats",
    description: "Habitat restoration rebuilds ecosystems that support wildlife and sequester carbon.",
    impact: "Restored wetlands can filter 24,000 gallons of water per sq ft per day.",
    fact: "Wetlands cover 6% of Earth's surface but support 40% of all species.",
  },
  {
    icon: "Recycle",
    accent: "blue",
    category: "waste",
    title: "Reduce & Recycle",
    description: "Recycling one ton of paper saves 17 trees, 7,000 gallons of water, and 4,100 kWh of energy.",
    impact: "Americans generate 4.9 pounds of waste per person per day — composting cuts that by 30%.",
    fact: "Only 9% of plastic ever produced has been recycled — focus on reducing, not just recycling.",
  },
  {
    icon: "Cloud",
    accent: "cyan",
    category: "climate",
    title: "Combat Climate Change",
    description: "Individual actions compound — if everyone made one low-carbon choice daily, we'd halve emissions.",
    impact: "Planting 1 billion trees could capture 200 million tons of CO₂ — equivalent to taking 42 million cars off roads.",
    fact: "Global average temperature has risen 1.2°C since the pre-industrial era — the last decade was the hottest on record.",
  },
];

const EVENING_ACTIONS: ActionTemplate[] = [
  {
    icon: "Bird",
    accent: "amber",
    category: "birds",
    title: "Protect Bird Populations",
    description: "Bird populations have declined 25% in the past 30 years — building collisions and cats are major causes.",
    impact: "Keeping cats indoors and adding window markers can reduce bird deaths by up to 40% in residential areas.",
    fact: "Arctic Tern migrations span 56,000 miles annually — the longest migration of any animal on Earth.",
  },
  {
    icon: "BugPlay",
    accent: "teal",
    category: "reptiles",
    title: "Conserve Reptiles",
    description: "Reptiles regulate pest populations and serve as prey for many predators — they're vital to ecosystems.",
    impact: "Habitat loss threatens 25% of reptile species with extinction.",
    fact: "Sea turtle hatchlings use Earth's magnetic field to navigate across oceans — a built-in GPS.",
  },
  {
    icon: "BugPlay",
    accent: "indigo",
    category: "insects",
    title: "Save the Insects",
    description: "Insect populations have declined 45% in the last 25 years — they're the foundation of many food webs.",
    impact: "A single acre of native plants can support over 100,000 beneficial insects.",
    fact: "There are 1.5 million described insect species — and they make up roughly 80% of all known life forms.",
  },
  {
    icon: "CloudFog",
    accent: "indigo",
    category: "pollution",
    title: "Fight Pollution",
    description: "Air pollution kills 7 million people annually — reducing fossil fuel use saves lives.",
    impact: "Switching to LED bulbs and clean cooking reduces indoor air pollution by up to 90%.",
    fact: "Microplastics have been found in human blood, lungs, and even breast milk — there's no escape yet.",
  },
  {
    icon: "Wind",
    accent: "cyan",
    category: "clean-energy",
    title: "Switch to Clean Energy",
    description: "Wind and solar now generate electricity cheaper than coal in two-thirds of the world.",
    impact: "A single wind turbine can power 1,500 homes for a year.",
    fact: "Denmark gets 50% of its electricity from wind — showing what's possible at scale.",
  },
  {
    icon: "Building",
    accent: "blue",
    category: "green-cities",
    title: "Build Greener Cities",
    description: "Green buildings use 25% less energy and water than conventional ones.",
    impact: "Urban green spaces reduce city temperatures by up to 7°F during heat waves.",
    fact: "Over 50% of the world now lives in cities — green urban planning is the future.",
  },
  {
    icon: "CloudRain",
    accent: "blue",
    category: "water",
    title: "Protect Water Sources",
    description: "Wetlands act as natural filters — protecting them ensures clean water for millions.",
    impact: "Healthy wetlands can remove 7 trillion grams of nitrogen from water annually.",
    fact: "Only 2.5% of Earth's water is freshwater, and most of that is locked in ice or deep underground.",
  },
  {
    icon: "TreePine",
    accent: "green",
    category: "trees",
    title: "Support Urban Forestry",
    description: "Urban trees reduce energy costs by 10-20% by shading homes in summer.",
    impact: "Every million trees planted generates $10 million in annual benefits for communities.",
    fact: "Nashville is called the 'Tree City' with over 50% canopy cover — a model for other cities.",
  },
];

const NIGHT_ACTIONS: ActionTemplate[] = [
  {
    icon: "Moon",
    accent: "indigo",
    category: "air",
    title: "Reduce Light Pollution",
    description: "Artificial night lighting disrupts migration patterns of birds, sea turtles, and insects.",
    impact: "Dark-sky communities reduce light pollution by 50-80%, helping wildlife and astronomy.",
    fact: "A third of all life on Earth — including humans — has a circadian rhythm tied to natural light cycles.",
  },
  {
    icon: "Wind",
    accent: "cyan",
    category: "air",
    title: "Breathe Clean Air",
    description: "Nighttime is when many areas see peak pollution due to temperature inversions.",
    impact: "Indoor plants can remove 87% of air toxins in 24 hours — a cleaner bedroom helps you sleep better.",
    fact: "Houseplants can increase indoor humidity by 25% and reduce airborne bacteria levels.",
  },
  {
    icon: "Leaf",
    accent: "green",
    category: "plants",
    title: "Plant Night-Blooming Flowers",
    description: "Night-blooming flowers like jasmine and moonflower attract moths and bats that pollinate at dusk.",
    impact: "One night-blooming garden can support 50+ pollinator species during evening hours.",
    fact: "About 1 in 4 flowering plants bloom at night, relying on moths, bats, and beetles for pollination.",
  },
  {
    icon: "Recycling",
    accent: "blue",
    category: "waste",
    title: "Plan Zero-Waste Tomorrow",
    description: "Starting tomorrow with a zero-waste meal plan can cut your food waste by 70%.",
    impact: "Composting kitchen scraps reduces household waste by 30% and creates nutrient-rich soil.",
    fact: "If food waste were a country, it would be the third-largest emitter of greenhouse gases.",
  },
  {
    icon: "Droplets",
    accent: "blue",
    category: "water",
    title: "Save Water Overnight",
    description: "Running full loads only and fixing leaks overnight saves 1,000+ gallons weekly.",
    impact: "A 10-minute shower reduction saves 1,200 gallons per month.",
    fact: "The average American uses 82 gallons of water per day at home — leaving the house at midnight saves nothing, so make it count.",
  },
  {
    icon: "Battery",
    accent: "amber",
    category: "clean-energy",
    title: "Unplug & Save Energy",
    description: "Electronics draw 'phantom load' even when off — unplugging saves 100+ kWh per year.",
    impact: "If every U.S. household unplugged one device, we'd save enough electricity to power 1.5 million homes.",
    fact: "The average home's phantom load costs $100-200 annually — the '4th biggest appliance' in your house.",
  },
  {
    icon: "Shield",
    accent: "teal",
    category: "climate",
    title: "Offset Your Carbon Footprint",
    description: "Carbon offsets fund verified projects like reforestation and renewable energy development.",
    impact: "A $5 monthly offset can neutralize one person's daily carbon footprint entirely.",
    fact: "The average person's carbon footprint is 10,000 kg CO₂/year — roughly one tree can offset 22 kg annually.",
  },
  {
    icon: "Globe",
    accent: "indigo",
    category: "biodiversity",
    title: "Dream of a Greener Tomorrow",
    description: "Biodiversity loss is a top global risk — protecting ecosystems protects us all.",
    impact: "Even urban gardens can increase local biodiversity by 20-30%.",
    fact: "The Living Planet Index shows an average 69% decline in monitored wildlife populations since 1970.",
  },
];

const PERIOD_ACTION_MAP: Record<TimePeriod, ActionTemplate[]> = {
  morning: MORNING_ACTIONS,
  afternoon: AFTERNOON_ACTIONS,
  evening: EVENING_ACTIONS,
  night: NIGHT_ACTIONS,
};

export function getEnvironmentalActionsForPeriod(period: TimePeriod): ActionTemplate[] {
  return PERIOD_ACTION_MAP[period];
}

export function getRandomActionForPeriod(period: TimePeriod, seed?: number): EnvironmentalAction {
  const actions = PERIOD_ACTION_MAP[period];
  const index = seed !== undefined ? seed % actions.length : Math.floor(Math.random() * actions.length);
  const template = actions[index];
  return {
    period,
    greeting: period === "morning" ? "Good Morning" : period === "afternoon" ? "Good Afternoon" : period === "evening" ? "Good Evening" : "Good Night",
    ...template,
  };
}

export function getDailyActionForPeriod(period: TimePeriod, date: Date = new Date()): EnvironmentalAction {
  // Deterministic selection based on the day — so the action for a given
  // period is stable within a day, giving users something to return to.
  const daySeed = Math.floor(date.getTime() / (1000 * 60 * 60 * 24));
  return getRandomActionForPeriod(period, daySeed);
}

export { PERIOD_ACTION_MAP, MORNING_ACTIONS, AFTERNOON_ACTIONS, EVENING_ACTIONS, NIGHT_ACTIONS };
