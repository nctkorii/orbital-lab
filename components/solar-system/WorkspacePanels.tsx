"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Crosshair,
  Eye,
  EyeOff,
  Gauge,
  Info,
  Minus,
  Orbit,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { planets, planetById } from "@/data/planets";
import { useSimulation } from "@/contexts/SimulationContext";
import {
  distanceAU,
  formatCompactNumber,
  formatDistanceAU,
  heliocentricPosition,
} from "@/lib/orbital-mechanics";

const categoryLabels = {
  terrestrial: "Terrestrial",
  "gas-giant": "Gas giants",
  "ice-giant": "Ice giants",
} as const;

export function ObjectBrowser() {
  const { selectedPlanetId, setSelectedPlanetId, requestFocus } = useSimulation();
  const [query, setQuery] = useState("");
  const filteredPlanets = planets.filter((planet) =>
    planet.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <aside className="side-panel object-browser" aria-label="Solar system objects">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">Object browser</span>
          <h2>Solar system</h2>
        </div>
        <span className="count-badge">08</span>
      </div>

      <label className="search-box">
        <Search size={15} aria-hidden="true" />
        <span className="sr-only">Search planets</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search objects"
        />
        <kbd>/</kbd>
      </label>

      <div className="object-groups">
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
                  const selected = planet.id === selectedPlanetId;
                  return (
                    <button
                      key={planet.id}
                      type="button"
                      className={`object-row${selected ? " is-selected" : ""}`}
                      onClick={() => setSelectedPlanetId(planet.id)}
                      onDoubleClick={() => {
                        setSelectedPlanetId(planet.id);
                        requestFocus();
                      }}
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
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="module-roadmap">
        <span className="eyebrow">Simulation modules</span>
        <button type="button" className="roadmap-card is-active">
          <Orbit size={16} aria-hidden="true" />
          <span>
            Orbital positions
            <small>JPL approximate elements</small>
          </span>
          <span className="live-dot">Live</span>
        </button>
        <button type="button" className="roadmap-card" disabled>
          <Gauge size={16} aria-hidden="true" />
          <span>
            Gravity lab
            <small>Next module</small>
          </span>
          <span>02</span>
        </button>
      </div>
    </aside>
  );
}

export function PlanetInspector() {
  const { selectedPlanetId, date, requestFocus } = useSimulation();
  const planet = planetById[selectedPlanetId];
  const position = useMemo(
    () => heliocentricPosition(planet.elements, date),
    [date, planet.elements],
  );
  const currentDistance = distanceAU(position);

  return (
    <aside className="side-panel inspector" aria-label="Selected object details">
      <div className="inspector-hero">
        <div className="inspector-orbit-mark" aria-hidden="true">
          <span style={{ background: planet.accentColor }} />
        </div>
        <div>
          <span className="eyebrow">Selected object</span>
          <h2>{planet.name}</h2>
          <p>{categoryLabels[planet.category]} planet</p>
        </div>
      </div>

      <button type="button" className="focus-button" onClick={requestFocus}>
        <Crosshair size={15} aria-hidden="true" />
        Focus camera
        <span>F</span>
      </button>

      <section className="metric-feature">
        <div className="metric-feature-head">
          <span>Habitability index</span>
          <Info size={14} aria-label="Educational heuristic, not a NASA probability" />
        </div>
        <strong>{planet.habitabilityIndex}%</strong>
        <div className="meter-track" aria-hidden="true">
          <span style={{ width: `${planet.habitabilityIndex}%` }} />
        </div>
        <p>{planet.habitabilitySummary}</p>
        <small>Educational heuristic · not a probability of life</small>
      </section>

      <section className="stat-section">
        <h3>Physical profile</h3>
        <dl className="stat-grid">
          <div>
            <dt>Distance now</dt>
            <dd>{formatDistanceAU(currentDistance)}</dd>
          </div>
          <div>
            <dt>Mean radius</dt>
            <dd>{formatCompactNumber(planet.radiusKm)} km</dd>
          </div>
          <div>
            <dt>Surface gravity</dt>
            <dd>{planet.surfaceGravity.toFixed(2)} m/s²</dd>
          </div>
          <div>
            <dt>Escape velocity</dt>
            <dd>{planet.escapeVelocity.toFixed(2)} km/s</dd>
          </div>
          <div>
            <dt>Orbital period</dt>
            <dd>{formatCompactNumber(planet.orbitalPeriodDays)} d</dd>
          </div>
          <div>
            <dt>Known moons</dt>
            <dd>{planet.knownMoons}</dd>
          </div>
        </dl>
      </section>

      <section className="stat-section atmosphere-section">
        <h3>Environment</h3>
        <div className="atmosphere-row">
          <span>Atmosphere</span>
          <strong>{planet.atmosphere}</strong>
        </div>
        <div className="atmosphere-row">
          <span>Mean temperature</span>
          <strong>{planet.meanTemperatureC} °C</strong>
        </div>
      </section>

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

export function TimelineControls() {
  const {
    date,
    setDate,
    isPlaying,
    setIsPlaying,
    speedDaysPerSecond,
    setSpeedDaysPerSecond,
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
          <button
            type="button"
            className="icon-button"
            onClick={() => jumpDays(-1)}
            aria-label="Previous day"
          >
            <Minus size={15} />
          </button>
          <button
            type="button"
            className="play-button"
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? "Pause simulation" : "Play simulation"}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => jumpDays(1)}
            aria-label="Next day"
          >
            <Plus size={15} />
          </button>
        </div>

        <label className="date-control">
          <CalendarDays size={15} aria-hidden="true" />
          <span>
            Simulation date
            <input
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

        <label className="speed-control">
          Rate
          <select
            value={speedDaysPerSecond}
            onChange={(event) => setSpeedDaysPerSecond(Number(event.target.value))}
          >
            <option value={1}>1 day / sec</option>
            <option value={16}>16 days / sec</option>
            <option value={90}>90 days / sec</option>
            <option value={365}>1 year / sec</option>
          </select>
        </label>

        <button type="button" className="today-button" onClick={resetToNow}>
          <RotateCcw size={14} aria-hidden="true" />
          Today
        </button>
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
        <button
          type="button"
          className={`view-toggle${showOrbits ? " is-active" : ""}`}
          onClick={() => setShowOrbits(!showOrbits)}
          aria-pressed={showOrbits}
        >
          <Orbit size={14} aria-hidden="true" />
          Orbits
        </button>
        <button
          type="button"
          className={`view-toggle${showLabels ? " is-active" : ""}`}
          onClick={() => setShowLabels(!showLabels)}
          aria-pressed={showLabels}
        >
          {showLabels ? <Eye size={14} /> : <EyeOff size={14} />}
          Labels
        </button>
      </div>
    </div>
  );
}

export function SceneHud() {
  return (
    <>
      <div className="scene-hud-top">
        <span className="scene-chip">
          <span className="status-pulse" />
          Heliocentric model
        </span>
        <span className="scene-chip subtle">J2000 ecliptic</span>
      </div>
      <div className="scene-scale-note">
        <Sparkles size={13} aria-hidden="true" />
        <span>
          Display scale
          <strong>Log-compressed distance · exaggerated radii</strong>
        </span>
      </div>
      <div className="scene-help">Drag to orbit · Scroll to zoom · Select any world</div>
    </>
  );
}
