import { AchievementDefinition, GradeLevel, PlanetData, PlanetId } from '../types/game';

export const PLANETS: PlanetData[] = [
  {
    id: 'mercury',
    order: 1,
    name: 'Mercury',
    subtitle: 'Closest Planet to the Sun',
    imageUrl: '/src/assets/images/planet_mercury_1795760291404.jpg',
    accentHex: '#94A3B8',
    glowClass: 'shadow-slate-400/25',
    distanceFromSun: '57.9 million km',
    diameter: '4,879 km',
    yearLength: '88 Earth days',
    moonsCount: '0 moons',
    temperature: '-180°C to 430°C',
    description:
      'Mercury is the smallest planet in our Solar System and the closest world to the Sun. Its rocky, cratered surface looks much like Earth’s Moon because it has almost no atmosphere to protect it from space rocks.',
    facts: [
      'A full year on Mercury takes only 88 Earth days because it races around the Sun at 47 km per second.',
      'Even though Mercury is closest to the Sun, it is not the hottest planet—its lack of air lets heat escape at night.',
      'Mercury’s Caloris Basin is a giant ancient impact crater spanning about 1,550 kilometers wide.',
    ],
    badgeTitle: 'Mercury Trailblazer',
    badgeSummary: 'Completed the 5-step flight to the innermost rocky world.',
    certificateTitle: 'Inner Orbit Explorer — Mercury',
  },
  {
    id: 'venus',
    order: 2,
    name: 'Venus',
    subtitle: 'Brightest Planet in Our Sky',
    imageUrl: '/src/assets/images/planet_venus_1795760292010.jpg',
    accentHex: '#FBBF24',
    glowClass: 'shadow-amber-400/25',
    distanceFromSun: '108.2 million km',
    diameter: '12,104 km',
    yearLength: '225 Earth days',
    moonsCount: '0 moons',
    temperature: '465°C average',
    description:
      'Venus is nearly the same size as Earth, wrapped in thick golden-cream clouds of sulfuric acid and carbon dioxide. Those dense clouds trap heat like a blanket, making Venus the hottest planet in our Solar System.',
    facts: [
      'Venus spins backward compared to most planets, so the Sun rises in the west and sets in the east.',
      'One single day-night spin on Venus takes longer than its entire year orbiting the Sun.',
      'Because its bright clouds reflect sunlight so well, Venus shines as the brightest object in Earth’s night sky after the Moon.',
    ],
    badgeTitle: 'Venus Cloud Navigator',
    badgeSummary: 'Navigated past Venus’s thick golden cloud deck.',
    certificateTitle: 'Golden Atmosphere Pilot — Venus',
  },
  {
    id: 'earth',
    order: 3,
    name: 'Earth',
    subtitle: 'Our Living Blue Marble',
    imageUrl: '/src/assets/images/planet_earth_1795760292993.jpg',
    accentHex: '#38BDF8',
    glowClass: 'shadow-sky-400/30',
    distanceFromSun: '149.6 million km',
    diameter: '12,742 km',
    yearLength: '365.25 days',
    moonsCount: '1 moon',
    temperature: '15°C average',
    description:
      'Earth is our home planet and the only known world in the universe with liquid oceans on its surface and living ecosystems. Its nitrogen-oxygen atmosphere protects life and creates weather across blue seas and green continents.',
    facts: [
      'About 71% of Earth’s surface is covered by liquid water oceans.',
      'Earth travels around the Sun at about 107,000 kilometers per hour while spinning once every 24 hours.',
      'Our Moon helps stabilize Earth’s tilt, keeping our seasons steady and driving ocean tides.',
    ],
    badgeTitle: 'Blue Marble Guardian',
    badgeSummary: 'Returned safely to orbit our vibrant home world.',
    certificateTitle: 'Planetary Science Officer — Earth',
  },
  {
    id: 'mars',
    order: 4,
    name: 'Mars',
    subtitle: 'The Red Rocky Frontier',
    imageUrl: '/src/assets/images/planet_mars_1795760293597.jpg',
    accentHex: '#FB7185',
    glowClass: 'shadow-rose-400/25',
    distanceFromSun: '227.9 million km',
    diameter: '6,779 km',
    yearLength: '687 Earth days',
    moonsCount: '2 moons',
    temperature: '-65°C average',
    description:
      'Mars gets its rusty red color from iron oxide dust covering its rocky plains. Home to giant volcanoes, deep canyons, and polar ice caps, Mars is actively explored today by NASA rovers and orbiters.',
    facts: [
      'Olympus Mons on Mars is the tallest volcano in the Solar System—nearly three times the height of Mount Everest.',
      'Valles Marineris is a canyon system long enough to stretch across the entire United States.',
      'Mars has two small, potato-shaped moons named Phobos and Deimos.',
    ],
    badgeTitle: 'Red Planet Pathfinder',
    badgeSummary: 'Crossed the inner Solar System to touch Mars orbit.',
    certificateTitle: 'Mars Orbit Commander — Mars',
  },
  {
    id: 'jupiter',
    order: 5,
    name: 'Jupiter',
    subtitle: 'King of the Gas Giants',
    imageUrl: '/src/assets/images/planet_jupiter_1795760292525.jpg',
    accentHex: '#F59E0B',
    glowClass: 'shadow-amber-500/25',
    distanceFromSun: '778.5 million km',
    diameter: '139,820 km',
    yearLength: '11.9 Earth years',
    moonsCount: '95 known moons',
    temperature: '-110°C cloud tops',
    description:
      'Jupiter is the largest planet in our Solar System—more massive than all the other planets combined! Swirling bands of ammonia clouds and a gigantic spinning storm called the Great Red Spot paint its turbulent face.',
    facts: [
      'Over 1,300 Earths could fit inside the volume of Jupiter.',
      'Jupiter’s Great Red Spot is a hurricane-like storm larger than the entire planet Earth.',
      'Jupiter has the shortest day of any planet, spinning once around in less than 10 hours.',
    ],
    badgeTitle: 'Jupiter Storm Voyager',
    badgeSummary: 'Crossed the Asteroid Belt to reach the giant world.',
    certificateTitle: 'Deep Space Captain — Jupiter',
  },
  {
    id: 'saturn',
    order: 6,
    name: 'Saturn',
    subtitle: 'Jewel of the Ringed Worlds',
    imageUrl: '/src/assets/images/planet_saturn_1795760294224.jpg',
    accentHex: '#EAB308',
    glowClass: 'shadow-yellow-400/25',
    distanceFromSun: '1.43 billion km',
    diameter: '116,460 km',
    yearLength: '29.5 Earth years',
    moonsCount: '146 known moons',
    temperature: '-140°C cloud tops',
    description:
      'Saturn is famous for its dazzling, wide ring system made of billions of chunks of water ice and rock. This golden gas giant is mostly hydrogen and helium and has more moons than any other planet.',
    facts: [
      'Saturn’s rings stretch over 280,000 kilometers across, yet in many places they are only about 10 meters thick.',
      'Saturn is the least dense planet in our Solar System—less dense than liquid water.',
      'Titan, Saturn’s largest moon, has a thick golden haze and lakes of liquid methane.',
    ],
    badgeTitle: 'Ring System Ace',
    badgeSummary: 'Charted a course through Saturn’s icy ring plane.',
    certificateTitle: 'Cassini Ring Navigator — Saturn',
  },
  {
    id: 'uranus',
    order: 7,
    name: 'Uranus',
    subtitle: 'The Tilted Ice Giant',
    imageUrl: '/src/assets/images/planet_uranus_1795760294479.jpg',
    accentHex: '#22D3EE',
    glowClass: 'shadow-cyan-400/25',
    distanceFromSun: '2.87 billion km',
    diameter: '50,724 km',
    yearLength: '84 Earth years',
    moonsCount: '28 known moons',
    temperature: '-195°C average',
    description:
      'Uranus is a serene blue-green ice giant whose atmosphere contains methane gas that absorbs red light and reflects cyan blue. Uniquely among planets, Uranus is tipped completely onto its side as it orbits the Sun.',
    facts: [
      'Uranus rotates on its side at a 98-degree tilt, almost rolling like a ball around the Sun.',
      'Each pole on Uranus experiences 42 continuous Earth years of sunlight followed by 42 years of winter darkness.',
      'Uranus has 13 faint, narrow rings circling its tilted equator.',
    ],
    badgeTitle: 'Ice Giant Pioneer',
    badgeSummary: 'Reached the far outer ice giants of our Solar System.',
    certificateTitle: 'Outer Frontier Explorer — Uranus',
  },
  {
    id: 'moon',
    order: 8,
    name: 'The Moon',
    subtitle: 'Earth’s Cratered Natural Satellite',
    imageUrl: '/src/assets/images/planet_moon_1796701980149.jpg',
    accentHex: '#CBD5E1',
    glowClass: 'shadow-slate-300/25',
    distanceFromSun: '149.6 million km (384,400 km from Earth)',
    diameter: '3,474 km',
    yearLength: '27.3 Earth days (orbit)',
    moonsCount: 'Earth’s 1 moon',
    temperature: '-173°C to 127°C',
    description:
      'The Moon is Earth’s bright rocky companion and the only world beyond Earth where astronauts have walked. Its dusty surface is covered in ancient dark lava plains called maria and thousands of bright impact craters.',
    facts: [
      'The Moon is about 384,400 kilometers from Earth—far enough that all the other planets could almost fit side-by-side in between.',
      'Gravity on the Moon is only one-sixth as strong as Earth’s gravity, so astronauts can bounce high with every step.',
      'The Moon’s gravity pulls on Earth’s oceans, creating daily high and low tides across our coastlines.',
    ],
    badgeTitle: 'Lunar Touchdown Pioneer',
    badgeSummary: 'Reached Earth’s Moon after mastering the planets out to Uranus!',
    certificateTitle: 'Lunar Command Explorer — The Moon',
  },
  {
    id: 'sun',
    order: 9,
    name: 'The Sun',
    subtitle: 'Shining Star at the Heart of Our Solar System',
    imageUrl: '/src/assets/images/planet_sun_1796701980338.jpg',
    accentHex: '#F97316',
    glowClass: 'shadow-orange-500/30',
    distanceFromSun: 'Center of Solar System',
    diameter: '1,392,700 km',
    yearLength: '25–35 Earth days (spin)',
    moonsCount: '8 orbiting planets',
    temperature: '5,500°C surface',
    description:
      'The Sun is the massive, glowing star at the center of our Solar System. Made of super-hot hydrogen and helium plasma, its energy warms Earth, powers weather, and lights up every planet and moon.',
    facts: [
      'The Sun holds 99.86% of all the mass in our entire Solar System—about 1.3 million Earths could fit inside it.',
      'Light leaving the Sun takes about 8 minutes and 20 seconds to travel 150 million kilometers to reach Earth.',
      'Deep inside the Sun’s core, nuclear fusion reaches 15 million degrees Celsius, turning hydrogen into glowing starlight.',
    ],
    badgeTitle: 'Solar Star Grand Astronaut',
    badgeSummary: 'Completed the ultimate voyage from Mercury to Uranus, The Moon, and The Sun!',
    certificateTitle: 'Grand Solar System Astronaut — The Sun',
  },
];

export const PLANET_ORDER: PlanetId[] = PLANETS.map((p) => p.id);

export function getPlanetById(id: PlanetId): PlanetData {
  return PLANETS.find((p) => p.id === id) ?? PLANETS[0];
}

export function getNextPlanet(id: PlanetId): PlanetData | null {
  const index = PLANETS.findIndex((p) => p.id === id);
  if (index === -1 || index >= PLANETS.length - 1) return null;
  return PLANETS[index + 1];
}

export interface GradeInfo {
  grade: GradeLevel;
  label: string;
  ageHint: string;
  topics: string[];
}

export const GRADE_CURRICULA: GradeInfo[] = [
  {
    grade: 1,
    label: 'Grade 1',
    ageHint: 'Ages 6–7',
    topics: ['Addition & Subtraction up to 100', 'Counting & Skip Counting', 'Number Patterns', 'Missing Numbers'],
  },
  {
    grade: 2,
    label: 'Grade 2',
    ageHint: 'Ages 7–8',
    topics: ['Larger Addition & Subtraction', 'Basic Multiplication & Division', 'Number Patterns', 'Measurement Math'],
  },
  {
    grade: 3,
    label: 'Grade 3',
    ageHint: 'Ages 8–9',
    topics: ['Multiplication & Division', 'Fractions Intro', 'Time Math (Hours & Minutes)', 'Perimeter & Place Value'],
  },
  {
    grade: 4,
    label: 'Grade 4',
    ageHint: 'Ages 9–10',
    topics: ['Multi-Digit × & ÷', 'Fractions & Decimals Intro', 'Factors & Multiples', 'Area & Geometry'],
  },
  {
    grade: 5,
    label: 'Grade 5',
    ageHint: 'Ages 10–11',
    topics: ['Fractions & Mixed Numbers', 'Decimals & Percentages', 'Long × & ÷', 'Geometry & Word Problems'],
  },
  {
    grade: 6,
    label: 'Grade 6',
    ageHint: 'Ages 11–12',
    topics: ['Fraction Ops & Ratios', 'Decimals & Percentages', 'Integers & Basic Algebra', 'Geometry & Multi-Step'],
  },
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_step',
    title: 'First Thruster Burn',
    description: 'Answer your very first math question correctly to launch your spaceship.',
    requirementLabel: '1 correct answer',
    tier: 'bronze',
  },
  {
    id: 'streak_5',
    title: 'Precision Orbit',
    description: 'Answer 5 math questions correctly in a row without missing.',
    requirementLabel: '5 answer streak',
    tier: 'silver',
  },
  {
    id: 'streak_10',
    title: 'Flawless Flight',
    description: 'Answer 10 questions correctly in a row across your space missions without a miss!',
    requirementLabel: '10 answer streak',
    tier: 'gold',
  },
  {
    id: 'mercury_unlocked',
    title: 'Mercury Landing',
    description: 'Reach Mercury and unlock your first planet in the Solar System.',
    requirementLabel: 'Complete Mercury',
    tier: 'bronze',
  },
  {
    id: 'inner_planets',
    title: 'Inner System Explorer',
    description: 'Explore all four rocky inner planets: Mercury, Venus, Earth, and Mars.',
    requirementLabel: '4 planets completed',
    tier: 'silver',
  },
  {
    id: 'stars_25',
    title: 'Star Collector',
    description: 'Earn 25 mission stars from accurate math answers.',
    requirementLabel: '25 stars earned',
    tier: 'silver',
  },
  {
    id: 'stars_50',
    title: 'Constellation Ace',
    description: 'Earn 50 mission stars across your Solar System voyages.',
    requirementLabel: '50 stars earned',
    tier: 'gold',
  },
  {
    id: 'galaxy_master',
    title: 'Solar System Grand Astronaut',
    description: 'Complete all 9 destinations from Mercury through Uranus, The Moon, and The Sun!',
    requirementLabel: 'All 9 destinations completed',
    tier: 'cosmic',
  },
];
