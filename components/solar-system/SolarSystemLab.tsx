"use client";

import dynamic from "next/dynamic";
import { BookOpen, CircleHelp, FlaskConical, Github, Menu, Orbit } from "lucide-react";
import { SimulationProvider, useSimulation } from "@/contexts/SimulationContext";
import {
  ObjectBrowser,
  SelectedObjectInspector,
  SceneHud,
  TimelineControls,
} from "./WorkspacePanels";

const SolarScene = dynamic(
  () => import("./SolarScene").then((module) => module.SolarScene),
  {
    ssr: false,
    loading: () => (
      <div className="scene-loading" role="status" aria-live="polite">
        <span className="scene-loading-orbit" aria-hidden="true" />
        <span>Initializing orbital renderer</span>
      </div>
    ),
  },
);

function SolarSystemWorkspace() {
  const { selectedObjectId } = useSimulation();

  return (
    <main className="space-lab">
        <header className="app-header">
          <a className="brand" href="#workspace" aria-label="Orbital Lab home">
            <span className="brand-mark">
              <Orbit size={20} aria-hidden="true" />
            </span>
            <span>
              ORBITAL<span>/LAB</span>
              <small>Solar system workspace</small>
            </span>
          </a>

          <nav className="primary-nav" aria-label="Primary navigation">
            <a className="is-active" href="#workspace">
              <Orbit size={15} aria-hidden="true" />
              Explore
            </a>
            <a href="#modules">
              <FlaskConical size={15} aria-hidden="true" />
              Simulate
            </a>
            <a href="#learn">
              <BookOpen size={15} aria-hidden="true" />
              Learn
            </a>
          </nav>

          <div className="header-actions">
            <span className="data-status">
              <span />
              NASA/JPL model
            </span>
            <a
              className="header-icon"
              href="https://ssd.jpl.nasa.gov/planets/approx_pos.html"
              target="_blank"
              rel="noreferrer"
              aria-label="Read the JPL orbital model source"
            >
              <CircleHelp size={17} />
            </a>
            <a
              className="header-icon desktop-only"
              href="https://github.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Project repository placeholder"
            >
              <Github size={17} />
            </a>
            <button className="header-icon mobile-menu" type="button" aria-label="Open menu">
              <Menu size={18} />
            </button>
          </div>
        </header>

        <div
          className={`workspace${selectedObjectId ? " has-inspector" : ""}`}
          id="workspace"
        >
          <ObjectBrowser />
          <section className="scene-workspace" aria-label="Interactive 3D solar system">
            <div className="scene-canvas">
              <SolarScene />
              <SceneHud />
            </div>
            <TimelineControls />
          </section>
          <SelectedObjectInspector />
        </div>
    </main>
  );
}

export function SolarSystemLab() {
  return (
    <SimulationProvider>
      <SolarSystemWorkspace />
    </SimulationProvider>
  );
}
