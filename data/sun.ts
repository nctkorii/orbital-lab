import type { CompositionItem, InteriorLayer } from "@/data/planet-education";

export const sun = {
  id: "sun" as const,
  name: "Sun",
  classification: "G2 V · yellow dwarf star",
  color: "#ff9f1c",
  accentColor: "#ffc85a",
  radiusKm: 700_000,
  massKg: 1.989e30,
  surfaceGravity: 274,
  ageYears: 4.5e9,
  solarSystemMassPercent: 99.8,
  sourceUrl: "https://science.nasa.gov/sun/facts/",
};

export const sunEducation: {
  summary: string;
  compositionLabel: string;
  compositionNote: string;
  composition: CompositionItem[];
  rotation: string;
  galacticYear: string;
  photosphereTemperature: string;
  coreTemperature: string;
  coronaTemperature: string;
  solarCycle: string;
  activity: string;
  solarWeather: string;
  interior: InteriorLayer[];
} = {
  summary:
    "The Sun is the solar system’s only star: a 4.5-billion-year-old sphere of hot plasma whose gravity holds the planets in orbit and whose energy supports nearly all life on Earth.",
  compositionLabel: "Photosphere atoms",
  compositionNote:
    "Approximate abundance by number of atoms in the visible surface; minor elements are grouped.",
  composition: [
    { label: "Hydrogen", value: 90.965, color: "#ffc85a" },
    { label: "Helium", value: 8.889, color: "#68dddb" },
    { label: "Other elements", value: 0.146, color: "#9b7fe8" },
  ],
  rotation: "≈25 days at equator · ≈36 days at poles",
  galacticYear: "≈230 million Earth years",
  photosphereTemperature: "≈5,500 °C",
  coreTemperature: "≈15 million °C",
  coronaTemperature: "Up to ≈2 million °C",
  solarCycle: "≈11 years",
  activity: "Sunspots, flares, prominences, and coronal mass ejections",
  solarWeather:
    "The solar wind and eruptions can drive auroras and disrupt satellites, radio, and power systems.",
  interior: [
    {
      name: "Corona",
      description: "The Sun’s thin outer atmosphere extends millions of kilometres into space.",
      color: "#8f6638",
      size: 100,
    },
    {
      name: "Photosphere",
      description: "The roughly 500-km-thick visible surface radiates most sunlight we see.",
      color: "#f2a52b",
      size: 87,
    },
    {
      name: "Convection zone",
      description: "Rising and sinking plasma carries heat toward the visible surface.",
      color: "#dd6f20",
      size: 70,
    },
    {
      name: "Radiative zone",
      description: "Energy travels outward mainly as photons through dense plasma.",
      color: "#efb344",
      size: 49,
    },
    {
      name: "Core",
      description: "Hydrogen fusion creates helium and releases the Sun’s energy.",
      color: "#fff1ac",
      size: 25,
    },
  ],
};
