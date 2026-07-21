"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowUpRight,
  Atom,
  CalendarDays,
  ChevronDown,
  Check,
  Clock3,
  Crosshair,
  Eye,
  EyeOff,
  Gauge,
  Info,
  Layers3,
  Minus,
  MousePointer2,
  Orbit,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { planets } from "@/data/planets";
import {
  dwarfPlanets,
  representativeAsteroids,
  smallBodies,
} from "@/data/small-bodies";
import {
  planetEducation,
  type CompositionItem,
  type InteriorLayer,
} from "@/data/planet-education";
import { sun, sunEducation } from "@/data/sun";
import {
  useSimulation,
  type SimulationRateId,
} from "@/contexts/SimulationContext";
import type {
  CelestialObjectId,
  Planet,
  SceneObjectGroup,
  SmallBody,
} from "@/types/space";
import {
  distanceAU,
  formatCompactNumber,
  formatDistanceAU,
  heliocentricPosition,
} from "@/lib/orbital-mechanics";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const categoryLabels = {
  terrestrial: "Terrestrial",
  "gas-giant": "Gas giants",
  "ice-giant": "Ice giants",
} as const;

const simulationRateOptions: ReadonlyArray<{
  id: SimulationRateId;
  label: string;
  shortLabel: string;
  detail: string;
}> = [
  {
    id: "hour",
    label: "1 hour / sec",
    shortLabel: "1 H / S",
    detail: "Precision",
  },
  {
    id: "six-hours",
    label: "6 hours / sec",
    shortLabel: "6 H / S",
    detail: "Local days",
  },
  {
    id: "day",
    label: "24 hours / sec",
    shortLabel: "24 H / S",
    detail: "Daily orbit",
  },
  {
    id: "week",
    label: "7 days / sec",
    shortLabel: "7 D / S",
    detail: "Weekly orbit",
  },
  {
    id: "month",
    label: "1 calendar month / sec",
    shortLabel: "1 MO / S",
    detail: "Monthly orbit",
  },
  {
    id: "half-year",
    label: "6 months / sec",
    shortLabel: "6 MO / S",
    detail: "Seasonal orbit",
  },
  {
    id: "year",
    label: "1 calendar year / sec",
    shortLabel: "1 YR / S",
    detail: "Annual orbit",
  },
];

function SimulationRateControl({
  value,
  onChange,
}: {
  value: SimulationRateId;
  onChange: (value: SimulationRateId) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = simulationRateOptions.findIndex(
    (option) => option.id === value,
  );
  const selectedOption =
    simulationRateOptions[selectedIndex] ?? simulationRateOptions[0];

  const focusOption = useCallback((index: number) => {
    const normalizedIndex =
      (index + simulationRateOptions.length) % simulationRateOptions.length;
    window.requestAnimationFrame(() =>
      optionRefs.current[normalizedIndex]?.focus(),
    );
  }, []);

  const closeAndRestoreFocus = useCallback(() => {
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAndRestoreFocus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeAndRestoreFocus, open]);

  const openFromTrigger = (direction: 1 | -1) => {
    setOpen(true);
    focusOption(selectedIndex + direction);
  };

  return (
    <div className={`rate-selector${open ? " is-open" : ""}`} ref={rootRef}>
      <span className="rate-selector-label" id="simulation-rate-label">
        Sim rate
      </span>
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        className="rate-selector-trigger"
        aria-labelledby="simulation-rate-label simulation-rate-value"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="simulation-rate-menu"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            openFromTrigger(1);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            openFromTrigger(-1);
          }
        }}
      >
        <span className="rate-selector-value" id="simulation-rate-value">
          <strong>{selectedOption.shortLabel}</strong>
          <small>{selectedOption.detail}</small>
        </span>
        <ChevronDown size={14} aria-hidden="true" />
      </Button>
      {open && (
        <div
          className="rate-selector-menu"
          id="simulation-rate-menu"
          role="listbox"
          aria-labelledby="simulation-rate-label"
        >
          <div className="rate-selector-menu-head" aria-hidden="true">
            <span>Temporal multiplier</span>
            <span>UTC</span>
          </div>
          {simulationRateOptions.map((option, index) => {
            const selected = option.id === value;
            return (
              <button
                key={option.id}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                className="rate-selector-option"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(option.id);
                  closeAndRestoreFocus();
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    focusOption(index + 1);
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    focusOption(index - 1);
                  } else if (event.key === "Home") {
                    event.preventDefault();
                    focusOption(0);
                  } else if (event.key === "End") {
                    event.preventDefault();
                    focusOption(simulationRateOptions.length - 1);
                  } else if (event.key === "Escape") {
                    event.preventDefault();
                    closeAndRestoreFocus();
                  }
                }}
              >
                <span className="rate-option-code">{option.shortLabel}</span>
                <span className="rate-option-copy">
                  <strong>{option.label}</strong>
                  <small>{option.detail}</small>
                </span>
                <Check size={13} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ObjectBrowser() {
  const { selectedObjectId, selectObjectFromBrowser, focusObject } =
    useSimulation();
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const filteredPlanets = planets.filter((planet) =>
    planet.name.toLowerCase().includes(normalizedQuery),
  );
  const filteredDwarfPlanets = dwarfPlanets.filter((body) =>
    body.name.toLowerCase().includes(normalizedQuery),
  );
  const filteredAsteroids = representativeAsteroids.filter((body) =>
    body.name.toLowerCase().includes(normalizedQuery),
  );
  const showSun = sun.name.toLowerCase().includes(normalizedQuery);

  return (
    <aside className="side-panel object-browser" aria-label="Solar system objects">
      <ScrollArea className="object-browser-scroll">
      <div className="object-browser-content">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">Object catalog</span>
          <h2>Solar System</h2>
        </div>
        <Badge variant="muted" className="count-badge">17 objects</Badge>
      </div>

      <label className="search-box">
        <Search size={15} aria-hidden="true" />
        <span className="sr-only">Search solar system objects</span>
        <input
          name="object-search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search objects…"
        />
        <kbd>/</kbd>
      </label>

      <div className="object-groups">
        {showSun && (
          <section className="object-group">
            <h3>
              <ChevronDown size={13} aria-hidden="true" />
              Stars
              <span>1</span>
            </h3>
            <div className="object-list">
              <Button
                type="button"
                variant="ghost"
                className={`object-row${selectedObjectId === "sun" ? " is-selected" : ""}`}
                onClick={() => selectObjectFromBrowser("sun")}
                onDoubleClick={() => focusObject("sun")}
                aria-pressed={selectedObjectId === "sun"}
              >
                <span
                  className="planet-swatch sun-swatch"
                  style={{
                    background:
                      "radial-gradient(circle at 35% 30%, #fff2a3, #ffb522 48%, #e76f18 92%)",
                  }}
                />
                <span className="object-name">
                  {sun.name}
                  <small>G2 V · central star</small>
                </span>
                <span className="object-status" aria-label="Dataset available" />
              </Button>
            </div>
          </section>
        )}
        {Object.entries(categoryLabels).map(([category, label]) => {
          const categoryPlanets = filteredPlanets.filter(
            (planet) => planet.category === category,
          );
          if (!categoryPlanets.length) return null;
          return (
            <section key={category} className="object-group">
              <h3>
                <ChevronDown size={13} aria-hidden="true" />
                {label}
                <span>{categoryPlanets.length}</span>
              </h3>
              <div className="object-list">
                {categoryPlanets.map((planet) => {
                  const selected = planet.id === selectedObjectId;
                  return (
                    <Button
                      key={planet.id}
                      type="button"
                      variant="ghost"
                      className={`object-row${selected ? " is-selected" : ""}`}
                      onClick={() => selectObjectFromBrowser(planet.id)}
                      onDoubleClick={() => focusObject(planet.id)}
                      aria-pressed={selected}
                    >
                      <span
                        className="planet-swatch"
                        style={{
                          background: `radial-gradient(circle at 35% 30%, ${planet.accentColor}, ${planet.color} 58%, #111 130%)`,
                        }}
                      />
                      <span className="object-name">
                        {planet.name}
                        <small>{planet.meanDistanceAU.toFixed(planet.meanDistanceAU < 10 ? 2 : 1)} AU</small>
                      </span>
                      <span className="object-status" aria-label="Dataset available" />
                    </Button>
                  );
                })}
              </div>
            </section>
          );
        })}
        <SmallBodyBrowserGroup
          title="Dwarf planets"
          bodies={filteredDwarfPlanets}
          selectedObjectId={selectedObjectId}
          selectObjectFromBrowser={selectObjectFromBrowser}
          focusObject={focusObject}
        />
        <SmallBodyBrowserGroup
          title="Major asteroids"
          bodies={filteredAsteroids}
          selectedObjectId={selectedObjectId}
          selectObjectFromBrowser={selectObjectFromBrowser}
          focusObject={focusObject}
        />
      </div>

      <Separator className="browser-separator" />
      <div className="module-roadmap" id="modules">
        <span className="eyebrow">Simulation modules</span>
        <Button type="button" variant="outline" className="roadmap-card is-active">
          <Orbit size={16} aria-hidden="true" />
          <span>
            Orbital positions
            <small>JPL approximate elements</small>
          </span>
          <Badge variant="success" className="live-dot">Live</Badge>
        </Button>
        <Button type="button" variant="outline" className="roadmap-card" disabled>
          <Gauge size={16} aria-hidden="true" />
          <span>
            Gravity lab
            <small>Next module</small>
          </span>
          <span>02</span>
        </Button>
      </div>
      </div>
      </ScrollArea>
    </aside>
  );
}

function SmallBodyBrowserGroup({
  title,
  bodies,
  selectedObjectId,
  selectObjectFromBrowser,
  focusObject,
}: {
  title: string;
  bodies: SmallBody[];
  selectedObjectId: CelestialObjectId | null;
  selectObjectFromBrowser: (id: CelestialObjectId) => void;
  focusObject: (id: CelestialObjectId) => void;
}) {
  if (!bodies.length) return null;

  return (
    <section className="object-group">
      <h3>
        <ChevronDown size={13} aria-hidden="true" />
        {title}
        <span>{bodies.length}</span>
      </h3>
      <div className="object-list">
        {bodies.map((body) => {
          const selected = body.id === selectedObjectId;
          return (
            <Button
              key={body.id}
              type="button"
              variant="ghost"
              className={`object-row${selected ? " is-selected" : ""}`}
              onClick={() => selectObjectFromBrowser(body.id)}
              onDoubleClick={() => focusObject(body.id)}
              aria-pressed={selected}
            >
              <span
                className={`planet-swatch${body.kind === "asteroid" ? " asteroid-swatch" : ""}`}
                style={{
                  background: `radial-gradient(circle at 35% 30%, ${body.accentColor}, ${body.color} 58%, #111 130%)`,
                }}
              />
              <span className="object-name">
                {body.name}
                <small>{body.meanDistanceAU.toFixed(1)} AU</small>
              </span>
              <span className="object-status" aria-label="JPL solution available" />
            </Button>
          );
        })}
      </div>
    </section>
  );
}

function AnimatedNumber({
  value,
  decimals = 0,
  suffix = "",
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) {
      const animationFrame = requestAnimationFrame(() => setDisplayValue(value));
      return () => cancelAnimationFrame(animationFrame);
    }

    let animationFrame = 0;
    const startAt = performance.now() + 160;
    const duration = 760;
    const animate = (now: number) => {
      const progress = Math.min(Math.max((now - startAt) / duration, 0), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(value * eased);
      if (progress < 1) animationFrame = requestAnimationFrame(animate);
    };
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value]);

  return (
    <span aria-label={`${value.toFixed(decimals)}${suffix}`}>
      <span aria-hidden="true">
        {displayValue.toFixed(decimals)}
        {suffix}
      </span>
    </span>
  );
}

function FocusButton({ objectId }: { objectId: CelestialObjectId }) {
  const { focusedObjectId, focusObject } = useSimulation();
  const isLocked = focusedObjectId === objectId;

  return (
    <Button
      type="button"
      variant="outline"
      className={`focus-button${isLocked ? " is-locked" : ""}`}
      onClick={() => focusObject(objectId)}
      aria-pressed={isLocked}
    >
      <Crosshair size={15} aria-hidden="true" />
      {isLocked ? "Camera locked" : "Focus camera"}
      <span>F</span>
    </Button>
  );
}

type InspectorTabId = "overview" | "climate" | "interior";

const inspectorTabs: Array<{
  id: InspectorTabId;
  label: string;
  icon: typeof Atom;
}> = [
  { id: "overview", label: "Overview", icon: Atom },
  { id: "climate", label: "Climate", icon: Clock3 },
  { id: "interior", label: "Interior", icon: Layers3 },
];

function InspectorTabBar({
  activeTab,
  onChange,
}: {
  activeTab: InspectorTabId;
  onChange: (tab: InspectorTabId) => void;
}) {
  return (
    <div className="inspector-tabs" role="tablist" aria-label="Object information">
      {inspectorTabs.map((tab) => {
        const Icon = tab.icon;
        const selected = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            className={selected ? "is-active" : undefined}
            aria-selected={selected}
            aria-controls="inspector-panel"
            onClick={() => onChange(tab.id)}
          >
            <Icon size={14} aria-hidden="true" />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

function CompositionSection({
  label,
  note,
  items,
}: {
  label: string;
  note: string;
  items: CompositionItem[];
}) {
  return (
    <section className="stat-section composition-section">
      <h3 className="section-heading">
        <Atom size={13} aria-hidden="true" />
        Composition
      </h3>
      <Card className="composition-card">
        <div className="composition-head">
          <span>{label}</span>
          <small>Approx. %</small>
        </div>
        <div className="composition-bar" aria-hidden="true">
          {items.map((item, index) => (
            <span
              key={item.label}
              style={{
                width: `${item.value}%`,
                backgroundColor: item.color,
                animationDelay: `${160 + index * 80}ms`,
              }}
            />
          ))}
        </div>
        <ul className="composition-list">
          {items.map((item) => {
            const decimals = Number.isInteger(item.value)
              ? 0
              : item.value < 1
                ? 3
                : 2;
            return (
              <li key={item.label}>
                <span className="composition-name">
                  <i style={{ backgroundColor: item.color }} aria-hidden="true" />
                  {item.label}
                </span>
                <strong>
                  <AnimatedNumber
                    value={item.value}
                    decimals={decimals}
                    suffix="%"
                  />
                </strong>
              </li>
            );
          })}
        </ul>
        <p className="data-note">{note}</p>
      </Card>
    </section>
  );
}

function ObjectInterior({
  layers,
  ariaLabel,
}: {
  layers: InteriorLayer[];
  ariaLabel: string;
}) {
  const [activeLayerIndex, setActiveLayerIndex] = useState(0);
  const activeLayer = layers[activeLayerIndex];

  return (
    <div className="interior-card">
      <div
        className="interior-model"
        role="group"
        aria-label={ariaLabel}
      >
        <span className="interior-axis" aria-hidden="true" />
        {layers.map((layer, index) => (
          <button
            key={layer.name}
            type="button"
            className={`interior-layer${index === activeLayerIndex ? " is-active" : ""}`}
            style={{
              width: `${layer.size}%`,
              height: `${layer.size}%`,
              backgroundColor: layer.color,
              zIndex: index + 1,
            }}
            onPointerEnter={() => setActiveLayerIndex(index)}
            onFocus={() => setActiveLayerIndex(index)}
            onClick={() => setActiveLayerIndex(index)}
            aria-label={`${layer.name}: ${layer.description}`}
            aria-pressed={index === activeLayerIndex}
          >
            <span className="sr-only">{layer.name}</span>
          </button>
        ))}
      </div>

      <div className="layer-detail" aria-live="polite">
        <span>
          Layer {activeLayerIndex + 1} / {layers.length}
        </span>
        <strong>{activeLayer.name}</strong>
        <p>{activeLayer.description}</p>
      </div>
    </div>
  );
}

function PlanetInspector({ planet }: { planet: Planet }) {
  const { date } = useSimulation();
  const [activeTab, setActiveTab] = useState<InspectorTabId>("overview");
  const position = useMemo(
    () => heliocentricPosition(planet.elements, date),
    [date, planet.elements],
  );
  const currentDistance = distanceAU(position);
  const education = planetEducation[planet.id];

  return (
    <aside
      className="side-panel inspector planet-inspector"
      aria-label={`${planet.name} details`}
    >
      <div className="inspector-hero">
        <div className="inspector-orbit-mark" aria-hidden="true">
          <span style={{ background: planet.accentColor }} />
        </div>
        <div>
          <span className="eyebrow">Selected object</span>
          <h2>{planet.name}</h2>
          <p>{categoryLabels[planet.category]} planet</p>
        </div>
        <span className="inspector-object-code" aria-hidden="true">
          {planet.name.slice(0, 3).toUpperCase()}–{String(planets.indexOf(planet) + 1).padStart(2, "0")}
        </span>
      </div>

      <p className="planet-summary">{education.summary}</p>

      <FocusButton objectId={planet.id} />

      <InspectorTabBar activeTab={activeTab} onChange={setActiveTab} />

      <div
        className="inspector-tab-panel"
        id="inspector-panel"
        role="tabpanel"
      >
        {activeTab === "overview" ? (
          <>
            <Card className="metric-feature">
              <div className="metric-feature-head">
                <span>Habitability index</span>
                <Info size={14} aria-label="Educational heuristic, not a NASA probability" />
              </div>
              <div className="metric-feature-value">
                <strong>
                  <AnimatedNumber value={planet.habitabilityIndex} suffix="%" />
                </strong>
                <p>{planet.habitabilitySummary}</p>
              </div>
              <div className="meter-track" aria-hidden="true">
                <span style={{ width: `${planet.habitabilityIndex}%` }} />
              </div>
            </Card>

            <section className="stat-section profile-section">
              <div className="section-title-row">
                <h3>Physical profile</h3>
                <small>Live at selected date</small>
              </div>
              <dl className="stat-grid">
                <div><dt>Distance now</dt><dd>{formatDistanceAU(currentDistance)}</dd></div>
                <div><dt>Mean radius</dt><dd>{formatCompactNumber(planet.radiusKm)} km</dd></div>
                <div><dt>Surface gravity</dt><dd>{planet.surfaceGravity.toFixed(2)} m/s²</dd></div>
                <div><dt>Escape velocity</dt><dd>{planet.escapeVelocity.toFixed(2)} km/s</dd></div>
                <div><dt>Orbital period</dt><dd>{formatCompactNumber(planet.orbitalPeriodDays)} d</dd></div>
                <div><dt>Known moons</dt><dd>{planet.knownMoons}</dd></div>
              </dl>
            </section>

            <section className="stat-section atmosphere-section">
              <h3>Environment</h3>
              <div className="atmosphere-row">
                <span>Atmosphere</span><strong>{planet.atmosphere}</strong>
              </div>
              <div className="atmosphere-row">
                <span>Mean temperature</span><strong>{planet.meanTemperatureC} °C</strong>
              </div>
            </section>

            <CompositionSection
              label={education.compositionLabel}
              note={education.compositionNote}
              items={education.composition}
            />
          </>
        ) : null}

        {activeTab === "climate" ? (
          <section className="stat-section climate-section">
            <div className="section-title-row">
              <h3 className="section-heading">
                <Clock3 size={13} aria-hidden="true" />
                Time & climate
              </h3>
              <small>Planetary conditions</small>
            </div>
            <dl className="time-grid">
              <div><dt>Year length</dt><dd>{education.yearLength}</dd></div>
              <div><dt>Day length</dt><dd>{education.dayLength}</dd></div>
            </dl>
            <div className="climate-facts">
              <article><span>Temperature</span><p>{education.temperature}</p></article>
              <article><span>Seasons</span><p>{education.seasons}</p></article>
              <article><span>Peak winds</span><p>{education.winds}</p></article>
              <article><span>Signature weather</span><p>{education.stormSystem}</p></article>
            </div>
          </section>
        ) : null}

        {activeTab === "interior" ? (
          <section className="stat-section interior-section">
            <div className="section-title-row">
              <h3 className="section-heading">
                <Layers3 size={13} aria-hidden="true" />
                Interior layers
              </h3>
              <small>Simplified cutaway</small>
            </div>
            <div className="interior-kicker">
              <MousePointer2 size={13} aria-hidden="true" />
              Hover or focus a layer to inspect it
            </div>
            <ObjectInterior
              key={planet.id}
              layers={education.interior}
              ariaLabel={`Interactive simplified ${planet.name} interior`}
            />
            <p className="data-note interior-note">Simplified cutaway · not to scale</p>
          </section>
        ) : null}
      </div>

      <a
        className="source-link"
        href={`https://science.nasa.gov/${planet.id}/facts/`}
        target="_blank"
        rel="noreferrer"
      >
        NASA world profile
        <ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </aside>
  );
}

function SunInspector() {
  const [activeTab, setActiveTab] = useState<InspectorTabId>("overview");

  return (
    <aside
      className="side-panel inspector sun-inspector"
      aria-label="Sun details"
    >
      <div className="inspector-hero">
        <div className="inspector-orbit-mark sun-mark" aria-hidden="true">
          <span />
        </div>
        <div>
          <span className="eyebrow">Selected object</span>
          <h2>{sun.name}</h2>
          <p>{sun.classification}</p>
        </div>
      </div>

      <p className="planet-summary">{sunEducation.summary}</p>

      <FocusButton objectId="sun" />

      <InspectorTabBar activeTab={activeTab} onChange={setActiveTab} />

      <div
        className="inspector-tab-panel"
        id="inspector-panel"
        role="tabpanel"
      >
      {activeTab === "overview" ? (
      <>

      <div className="inspector-overview-grid">
      <Card className="metric-feature solar-mass-feature">
        <div className="metric-feature-head">
          <span>Solar system mass</span>
          <Info size={14} aria-label="Share of solar system mass held by the Sun" />
        </div>
        <strong>
          <AnimatedNumber
            value={sun.solarSystemMassPercent}
            decimals={1}
            suffix="%"
          />
        </strong>
        <div className="meter-track" aria-hidden="true">
          <span style={{ width: `${sun.solarSystemMassPercent}%` }} />
        </div>
        <p>The Sun contains nearly all of the solar system’s mass.</p>
        <small>NASA estimate · rounded</small>
      </Card>

      <section className="stat-section">
        <h3>Stellar profile</h3>
        <dl className="stat-grid">
          <div>
            <dt>Classification</dt>
            <dd>G2 V yellow dwarf</dd>
          </div>
          <div>
            <dt>Age</dt>
            <dd>≈4.5 billion years</dd>
          </div>
          <div>
            <dt>Mean radius</dt>
            <dd>≈700,000 km</dd>
          </div>
          <div>
            <dt>Mass</dt>
            <dd>1.989 × 10³⁰ kg</dd>
          </div>
          <div>
            <dt>Surface gravity</dt>
            <dd>{sun.surfaceGravity} m/s²</dd>
          </div>
          <div>
            <dt>Galactic orbit</dt>
            <dd>{sunEducation.galacticYear}</dd>
          </div>
        </dl>
      </section>
      </div>

      <div className="inspector-data-grid">
      <section className="stat-section atmosphere-section">
        <h3>Thermal environment</h3>
        <div className="atmosphere-row">
          <span>Photosphere</span>
          <strong>{sunEducation.photosphereTemperature}</strong>
        </div>
        <div className="atmosphere-row">
          <span>Core</span>
          <strong>{sunEducation.coreTemperature}</strong>
        </div>
        <div className="atmosphere-row">
          <span>Corona</span>
          <strong>{sunEducation.coronaTemperature}</strong>
        </div>
      </section>

      <CompositionSection
        label={sunEducation.compositionLabel}
        note={sunEducation.compositionNote}
        items={sunEducation.composition}
      />
      </div>

      </>
      ) : null}

      {activeTab === "climate" ? (
      <section className="stat-section climate-section">
        <h3 className="section-heading">
          <Clock3 size={13} aria-hidden="true" />
          Rotation & activity
        </h3>
        <dl className="time-grid">
          <div>
            <dt>Differential rotation</dt>
            <dd>{sunEducation.rotation}</dd>
          </div>
          <div>
            <dt>Solar cycle</dt>
            <dd>{sunEducation.solarCycle}</dd>
          </div>
        </dl>
        <div className="climate-facts sun-activity-facts">
          <article>
            <span>Magnetic activity</span>
            <p>{sunEducation.activity}</p>
          </article>
          <article>
            <span>Space weather</span>
            <p>{sunEducation.solarWeather}</p>
          </article>
        </div>
      </section>
      ) : null}

      {activeTab === "interior" ? (
      <section className="stat-section interior-section sun-interior-section">
        <h3 className="section-heading">
          <Layers3 size={13} aria-hidden="true" />
          Solar layers
        </h3>
        <div className="interior-kicker">
          <MousePointer2 size={13} aria-hidden="true" />
          Hover or focus a layer to inspect it
        </div>
        <ObjectInterior
          layers={sunEducation.interior}
          ariaLabel="Interactive simplified Sun interior"
        />
        <p className="data-note interior-note">Simplified cutaway · not to scale</p>
      </section>
      ) : null}
      </div>

      <a
        className="source-link"
        href={sun.sourceUrl}
        target="_blank"
        rel="noreferrer"
      >
        NASA Sun profile
        <ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </aside>
  );
}

function SmallBodyInspector({ body }: { body: SmallBody }) {
  const { date } = useSimulation();
  const position = useMemo(
    () => heliocentricPosition(body.elements, date),
    [body.elements, date],
  );
  const currentDistance = distanceAU(position);

  return (
    <aside className="side-panel inspector small-body-inspector" aria-label={`${body.name} details`}>
      <div className="inspector-hero">
        <div className="inspector-orbit-mark" aria-hidden="true">
          <span style={{ background: body.accentColor }} />
        </div>
        <div>
          <span className="eyebrow">Selected object</span>
          <h2>{body.name}</h2>
          <p>{body.classification}</p>
        </div>
      </div>

      <p className="planet-summary">{body.summary}</p>
      <FocusButton objectId={body.id} />

      <Card className="metric-feature small-body-feature">
        <div className="metric-feature-head">
          <span>{body.kind === "dwarf-planet" ? "Small world profile" : "Main-belt profile"}</span>
          <Info size={14} aria-label="Scientific values use NASA and JPL sources" />
        </div>
        <strong className="small-body-class">
          {body.kind === "dwarf-planet" ? "DWARF" : "ASTEROID"}
        </strong>
        <p>{body.surface}</p>
        <small>Render radius is visibility-enhanced · values below are physical</small>
      </Card>

      <section className="stat-section">
        <h3>Physical & orbital profile</h3>
        <dl className="stat-grid">
          <div>
            <dt>Distance now</dt>
            <dd>{formatDistanceAU(currentDistance)}</dd>
          </div>
          <div>
            <dt>Mean radius</dt>
            <dd>{formatCompactNumber(body.radiusKm)} km</dd>
          </div>
          <div>
            <dt>Mean distance</dt>
            <dd>{body.meanDistanceAU.toFixed(3)} AU</dd>
          </div>
          <div>
            <dt>Orbital period</dt>
            <dd>{formatCompactNumber(body.orbitalPeriodDays)} d</dd>
          </div>
          <div>
            <dt>Geometric albedo</dt>
            <dd>{body.albedo === null ? "Unknown" : body.albedo.toFixed(3)}</dd>
          </div>
          <div>
            <dt>Known moons</dt>
            <dd>{body.knownMoons}</dd>
          </div>
        </dl>
      </section>

      <section className="stat-section atmosphere-section">
        <h3>Material profile</h3>
        <div className="atmosphere-row">
          <span>Surface visual</span>
          <strong>{body.surfaceVisualBasis}</strong>
        </div>
        <div className="atmosphere-row">
          <span>Composition</span>
          <strong>{body.composition}</strong>
        </div>
        <div className="atmosphere-row">
          <span>Bulk density</span>
          <strong>
            {body.densityGcm3 === null ? "Unknown" : `${body.densityGcm3.toFixed(2)} g/cm³`}
          </strong>
        </div>
      </section>

      <div className="source-link-stack">
        <a className="source-link" href={body.sourceUrl} target="_blank" rel="noreferrer">
          NASA object profile
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
        <a className="source-link" href={body.orbitSourceUrl} target="_blank" rel="noreferrer">
          JPL orbital solution
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
        {body.textureSourceUrl && (
          <a className="source-link" href={body.textureSourceUrl} target="_blank" rel="noreferrer">
            NASA surface visual
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        )}
      </div>
    </aside>
  );
}

export function SelectedObjectInspector() {
  const { selectedObjectId } = useSimulation();

  if (!selectedObjectId) {
    return (
      <aside
        className="side-panel inspector inspector-empty"
        aria-label="Object details"
      >
        <div className="inspector-empty-state">
          <span>Target link / standby</span>
          <strong>Select an object</strong>
          <p>Choose a world from the catalog or viewport to inspect its mission data.</p>
        </div>
      </aside>
    );
  }
  if (selectedObjectId === "sun") return <SunInspector key="sun" />;
  const planet = planets.find((candidate) => candidate.id === selectedObjectId);
  if (planet) return <PlanetInspector key={planet.id} planet={planet} />;
  const smallBody = smallBodies.find((candidate) => candidate.id === selectedObjectId);
  return smallBody ? <SmallBodyInspector key={smallBody.id} body={smallBody} /> : null;
}

export function TimelineControls() {
  const {
    date,
    setDate,
    isPlaying,
    setIsPlaying,
    simulationRate,
    setSimulationRate,
    orbitSpacing,
    setOrbitSpacing,
    showLabels,
    setShowLabels,
    showOrbits,
    setShowOrbits,
    jumpDays,
    resetToNow,
  } = useSimulation();

  const dateValue = date.toISOString().slice(0, 10);

  return (
    <div className="timeline-panel" aria-label="Simulation timeline">
      <div className="timeline-main">
        <div className="transport-controls">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="icon-button"
                onClick={() => jumpDays(-1)}
                aria-label="Previous day"
              >
                <Minus size={15} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Previous day</TooltipContent>
          </Tooltip>
          <Button
            type="button"
            variant="accent"
            size="icon"
            className="play-button"
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? "Pause simulation" : "Play simulation"}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="icon-button"
                onClick={() => jumpDays(1)}
                aria-label="Next day"
              >
                <Plus size={15} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Next day</TooltipContent>
          </Tooltip>
        </div>

        <label className="date-control">
          <CalendarDays size={15} aria-hidden="true" />
          <span>
            Simulation date
            <input
              name="simulation-date"
              type="date"
              min="1800-01-01"
              max="2050-12-31"
              value={dateValue}
              onChange={(event) => {
                const next = new Date(`${event.target.value}T12:00:00Z`);
                if (!Number.isNaN(next.getTime())) setDate(next);
              }}
            />
          </span>
        </label>

        <SimulationRateControl
          value={simulationRate}
          onChange={setSimulationRate}
        />

        <Button type="button" variant="secondary" size="sm" className="today-button" onClick={resetToNow}>
          <RotateCcw size={14} aria-hidden="true" />
          Today
        </Button>
      </div>

      <div className="timeline-settings">
        <label className="range-control">
          <span>
            Orbit spacing
            <output>{Math.round(orbitSpacing * 100)}%</output>
          </span>
          <input
            type="range"
            min="0.36"
            max="1"
            step="0.01"
            value={orbitSpacing}
            onChange={(event) => setOrbitSpacing(Number(event.target.value))}
          />
        </label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`view-toggle${showOrbits ? " is-active" : ""}`}
          onClick={() => setShowOrbits(!showOrbits)}
          aria-pressed={showOrbits}
        >
          <Orbit size={14} aria-hidden="true" />
          Orbits
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`view-toggle${showLabels ? " is-active" : ""}`}
          onClick={() => setShowLabels(!showLabels)}
          aria-pressed={showLabels}
        >
          {showLabels ? <Eye size={14} /> : <EyeOff size={14} />}
          Labels
        </Button>
      </div>
    </div>
  );
}

const layerRows: Array<{
  group: SceneObjectGroup;
  label: string;
  detail: string;
}> = [
  { group: "planets", label: "Planets", detail: "8 worlds" },
  { group: "dwarf-planets", label: "Dwarf planets", detail: "5 worlds" },
  { group: "asteroid-belt", label: "Asteroid belt", detail: "1,400 samples" },
  {
    group: "representative-asteroids",
    label: "Major asteroids",
    detail: "Vesta · Pallas · Hygiea",
  },
];

function SceneLayerMenu() {
  const [open, setOpen] = useState(false);
  const {
    sceneVisibility,
    setSceneGroupVisible,
    highlightGroup,
    highlightedGroup,
  } = useSimulation();

  return (
    <div className={`scene-layer-menu${open ? " is-open" : ""}`}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="scene-layer-trigger"
        onClick={() => setOpen((current) => !current)}
        aria-label="Open scene object visibility"
        aria-expanded={open}
      >
        <Layers3 size={16} aria-hidden="true" />
      </Button>
      {open && (
        <div className="scene-layer-popover">
          <div className="layer-popover-heading">
            <span>
              <small>Viewport</small>
              Scene objects
            </span>
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Close scene objects">
              <ChevronDown size={14} />
            </Button>
          </div>
          <div className="scene-layer-list">
            {layerRows.map((row) => {
              const visible = sceneVisibility[row.group];
              const highlighted = highlightedGroup === row.group;
              return (
                <div
                  key={row.group}
                  className={`scene-layer-row${highlighted ? " is-locating" : ""}`}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    className="scene-layer-locate"
                    onClick={() => highlightGroup(row.group)}
                    title={`Locate ${row.label}`}
                  >
                    <Crosshair size={13} aria-hidden="true" />
                    <span>
                      {row.label}
                      <small>{row.detail}</small>
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="scene-layer-visibility"
                    onClick={() => setSceneGroupVisible(row.group, !visible)}
                    aria-label={`${visible ? "Hide" : "Show"} ${row.label}`}
                    aria-pressed={visible}
                  >
                    {visible ? <Eye size={14} /> : <EyeOff size={14} />}
                  </Button>
                </div>
              );
            })}
          </div>
          <p>Click a name to locate it · cyan pulse lasts 3 seconds</p>
        </div>
      )}
    </div>
  );
}

export function SceneHud() {
  return (
    <>
      <div className="scene-hud-top">
        <Badge className="scene-chip">
          <span className="status-pulse" />
          Heliocentric model
        </Badge>
        <Badge variant="muted" className="scene-chip subtle">J2000 ecliptic</Badge>
        <Badge variant="muted" className="scene-chip subtle">Gaia DR3 · NASA SVS sky</Badge>
      </div>
      <div className="scene-scale-note">
        <Sparkles size={13} aria-hidden="true" />
        <span>
          Display scale
          <strong>Visibility-enhanced radii · correct size order</strong>
        </span>
      </div>
      <div className="scene-help">
        Drag to orbit · Scroll to zoom · Space to play/pause · Click empty space to clear
      </div>
      <SceneLayerMenu />
    </>
  );
}
