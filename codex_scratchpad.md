## Session Log

- 2026-07-21 12:15 EDT — GitHub publication for verified Lab release
  - Changed: Pushed the existing clean `codex/netlify-vinext-deployment` branch through commit `59ac539` to `origin`; GitHub now contains the full verified UI, focus-camera, overlap, and low-power rendering update set.
  - Mistakes/corrections: None. The user requested a GitHub push, so no additional source changes or PR were created.
  - Worked: Confirmed the remote, authenticated GitHub CLI session, clean worktree, ahead-only commit range, and successful tracked push.
  - Didn't work: N/A.
  - Next-time rule: For a release-only request, inspect the exact ahead range, push the existing verified branch, and do not introduce unrelated commits or a PR unless requested.

- 2026-07-21 12:05 EDT — Object-specific focus repair, collision-free Lab chrome, and adaptive low-power budget
  - Changed: Fixed paused CameraRig tracking so orbiting bodies retain their rendered position instead of falling back to the Sun; made every inspector Focus Camera control invoke its own object ID; replaced the header icon lockup with the startup-derived ORBITAL/LAB wordmark; rebuilt bulky nav, timeline, rate, focus, and inspector controls as compact low-contrast command surfaces; replaced the two colliding pseudo-element labels with bounded semantic empty-state content; and reduced GPU/React work through adaptive antialiasing, lower DPR/catalog/belt budgets, broader constrained-device detection, and 2 Hz non-scene clock synchronization.
  - Mistakes/corrections: The previous CameraRig branch treated “not actively playing” as “focus the origin,” so every paused planetary focus targeted the Sun. The previous UI skin also placed the timeline label outside its panel and assigned both decoration and long copy to the inspector's same pseudo-element.
  - Worked: Live 1280×720 browser QA shows a selected, paused Earth centered after Focus Camera, the ORBITAL/LAB header, a clean empty inspector, and no display-scale/timeline or inspector rail/text overlaps. Lint, Vinext build, all 11 regression tests, and diff checks pass.
  - Didn't work: The initial source dump was too broad and truncated; subsequent targeted searches isolated CameraRig and the two pseudo-element collisions cleanly.
  - Next-time rule: A camera target may use the origin only for the Sun; paused orbiting bodies must retain their rendered ephemeris position, and decorative pseudo-elements must never carry responsive UI copy.

- 2026-07-21 11:05 EDT — Static cyber-mission Lab UI and custom temporal selector
  - Changed: Added a dedicated final-layer Lab skin that restyles the header, catalog, viewport HUD, layer menu, timeline, inspector, cards, tabs, controls, and responsive states with the main menu's angular cyan/magenta cyber-mission language. Applied Oxanium to command surfaces while retaining Space Grotesk for longer educational copy. Replaced the native simulation-rate select with a branded temporal multiplier menu supporting mouse, Arrow keys, Home/End, Escape, focus restoration, and selected-state semantics.
  - Mistakes/corrections: None during implementation. The user explicitly limited this stage to interface work and requested no added animation effects, so the Lab skin disables interface transitions and removes the inspector entrance animation while leaving the scientific scene and simulation logic unchanged.
  - Worked: The new CSS is isolated in `app/lab-cyber-ui.css` and imported last, avoiding changes to startup or renderer code. Lint, Vinext production build, all 11 regression tests, and diff checks pass.
  - Didn't work: No browser visual QA was performed because the Sites workflow forbids browser inspection unless the user explicitly requests it; verification used compiled output and source contracts.
  - Next-time rule: Keep Lab presentation overrides isolated from scientific rendering, and implement branded non-native controls with complete keyboard/focus behavior before visual polish.

- 2026-07-21 09:45 EDT — Exhaust removal and randomized holographic probe callouts
  - Changed: Removed the probe exhaust markup, styles, animation, reference, and generated asset completely. Rebuilt all four subsystem tags as translucent cyan vector screens with angular double rails, scanline texture, lower-opacity glass, brighter type hierarchy, and randomized 180 ms cyan/magenta pixel-tear plus RGB text-split bursts. Implemented the randomness with one dormant timeout and direct class toggles so React does not rerender and no continuous glitch compositor runs.
  - Mistakes/corrections: The previous exhaust revision was still unwanted; the user explicitly superseded all earlier plume-placement guidance and requested complete removal. The first vector pass repeated vertical bars across each card and reduced readability; live browser QA exposed it, so the bars were removed and details were restored at desktop widths.
  - Worked: Browser QA shows four readable translucent vector callouts, zero exhaust/plume elements, and a naturally timed pixel-tear burst; lint, production build, all ten tests, and diff checks pass.
  - Didn't work: A full-card repeating technical grid made the labels resemble shutters instead of transparent screens.
  - Next-time rule: Keep probe callout screens optically open and readable; concentrate magenta/cyan corruption into brief randomized local tears rather than persistent full-panel texture.

- 2026-07-21 09:08 EDT — Atomic preload handoff, photographic exhaust, and startup render teardown
  - Changed: Concealed the complete startup menu until the preloader fully unmounts, kept the underlying workspace invisible throughout startup, replaced the separate startup WebGL star renderer with static CSS stars/orbital guides, removed the duplicate masked probe relight, consolidated the 24 individually animated telemetry rows into two field-level effects, froze large orbit/corner/callout compositor layers, and removed decorative attitude-jet layers. Rebuilt the rear-shield exhaust with a project-local generated photographic plume plate and a small animated hotspot while preserving the live probe, HUD, wake, callouts, READY control, and Lab renderer.
  - Mistakes/corrections: The prior pass only changed quality constants and left the costly startup compositor architecture intact, so CPU/GPU use did not materially change. Its clipped CSS plume became a dark trapezoid, and the translucent preloader exit exposed both wordmarks simultaneously. The first replacement plume was initially clipped by `contain: paint`; live QA exposed the clipping and containment was narrowed before handoff.
  - Worked: Mid-handoff browser QA shows the preloader present while the startup screen remains `is-preloading` and its accessible wordmark count is zero; after handoff the preloader count is zero. Startup now has no React Three Fiber canvas of its own, and entry teardown leaves exactly one Lab canvas. The final plume has a feathered white/amber/blue turbulent profile with no polygon edge. Lint, production build, all ten tests, and diff checks pass.
  - Didn't work: A purely gradient-based CSS exhaust could not reproduce the supplied turbulent reference without reading as geometry; a small purpose-built raster plate was the better visual and performance tradeoff.
  - Next-time rule: For performance regressions, count active renderers and compositor-promoted layers first; do not claim improvement from lower constants while duplicate canvases or full-screen animated effects remain alive.

- 2026-07-21 01:20 EDT — Rear-shield exhaust correction and near-zero idle rendering
  - Changed: Moved the travel exhaust from the visually incorrect bus-side location to behind the white rear/heat-shield assembly, rebuilt it as a widening translucent blue-white vacuum cone with a hot nozzle core, shortened the cover subtitle to “Mission Lab,” restored the normal arrow cursor, moved the wake canvas between the static star backdrop and photographic spacecraft, and removed the probe from wake-reactive targets while preserving wake response on callout cards and READY. Replaced the indefinitely scheduled startup WebGL loop with a three-frame warmup that sleeps afterward, capped wake painting at roughly 30 FPS with fewer points and a 1× buffer, capped simulation playback at 30 FPS/24 FPS constrained using wall-clock deltas, stopped playback invalidation in hidden tabs, selected low-power WebGL, and reduced automatic DPR/catalog/belt budgets.
  - Mistakes/corrections: The previous pass placed propulsion at the bus-side thruster cluster, but the user explicitly identified the white rear shield as the required visual origin. The prior startup “demand” renderer also continued invalidating at 8–12 FPS, so it was not truly idle.
  - Worked: Browser QA confirmed the subtitle, default cursor, one photographic plate, no probe wake target, the wake below the probe and inside the startup renderer, corrected rear-shield plume geometry, complete startup teardown after entry, and one idle Lab canvas with no selected object. Lint, production build, all ten tests, and diff checks pass.
  - Didn’t work: The first browser screenshot after a reload caught the intended preloader rather than the final menu; waiting for the known preload interval produced the correct final-state inspection. Activity Monitor CPU/GPU percentages cannot be guaranteed from source because totals depend on browser, viewport, device, and other tabs.
  - Next-time rule: “Demand rendering” counts as idle only when every invalidation source terminates; verify canvas scheduling, CSS layering, and target exclusions independently before claiming a zero-idle interaction.

- 2026-07-21 00:44 EDT — Fluid cursor wake, Parker travel plume, and adaptive render budget
  - Changed: Removed the complete whole-menu 3D tilt/parallax controller and replaced it with an event-driven screen wake that draws cyan/magenta displacement ripples only while the pointer is moving, briefly deforms nearby text/HUD/probe layers, and restores a true zero-state after 520 ms. Added a bus-side Parker directional-thruster vacuum plume, exhaust shock cells/particles, slow traveling star drift, and synchronized micro-motion for the probe and its callouts. Strengthened the four cyan corner acquisition effects, broadened loader and cover messaging from probe/JPL-only language to an interactive celestial simulation mission lab, and added hardware-aware DPR/catalog/belt budgets plus a 12/8-FPS visibility-aware startup renderer. Paused simulations now skip per-frame orbital recomputation during camera-only movement.
  - Mistakes/corrections: An initial CSS patch hunk for the wake text selector contained an accidental malformed context and was rejected cleanly; it was immediately reapplied as a smaller exact patch. No product regression was introduced.
  - Worked: The old pointer refs/CSS variables are absent; the wake uses no React state and stops its animation frame when empty; one photographic Parker plate remains; the main scene still demand-renders; lint, production build, all ten tests, and diff checks pass.
  - Didn’t work: No browser visual QA was performed because the existing-site workflow forbids browser inspection unless the user explicitly requests it; validation used source invariants, build output, and regression tests.
  - Next-time rule: Treat high-frequency interface motion as a short-lived render budget—write transient values through refs/CSS variables, cap pixels and particles by device class, and return every layer to a stable zero-state immediately after interaction.

- 2026-07-20 23:07 EDT — Data-corridor loader, stable Parker plate, and mission handoff
  - Changed: Replaced the rejected central preload hardware figure with an image-free, full-frame data corridor built from nested angular frames, perspective grid motion, oversized ORBITAL/LAB typography, scan sweeps, live readiness count, diagnostics, persistent magenta corruption, and the approved cyan border system. Removed every clipped duplicate Parker image and probe-local signal slice, bounded pointer tilt to a stable single-plate transform, synchronized the subsystem callout group with the probe's pointer translation and slow drift, and replaced the five-second black-hole WebGL sequence with a 2.65-second CSS mission-control handoff that reveals the Lab directly.
  - Mistakes/corrections: The previous loader's motherboard-like central figure did not meet the requested aesthetic, and the attempt to create 2.5D depth from five clipped copies of the same photographic plate produced apparent flipping while the callouts lived on a separate motion plane. The user required a fully remade loader, stable probe, attached callouts, and a cleaner post-READY transition.
  - Worked: Frame-by-frame recording review isolated the visual instability; exact browser QA confirms zero loader images/canvases, seven live corridor frames, no old board figure, one full-opacity probe image, zero depth/signal duplicates, shared callout drift, no overflow, zero black-hole canvases, and a clean transition into an unselected workspace. Lint, production build, all ten tests, and diff checks pass.
  - Didn't work: The browser page sandbox does not expose DOM event constructors or direct style mutation, so pointer stress verification relied on the simplified single-plate architecture, computed animation state, source assertions, and visual recordings rather than synthetic pointer injection.
  - Next-time rule: Never simulate photographic depth by reprojecting clipped duplicates under 3D rotation; use one stable plate with bounded parallax and move every anchored annotation through the same rig variables.

- 2026-07-20 21:02 EDT — Main-menu acquisition preloader and stable probe depth
  - Changed: Added a separate image-free cyberpunk acquisition gate inspired by the supplied Arago timing: a dark orbital hardware core, staged diagnostics, true readiness counter, progress rail, signal accents, and split-shutter reveal. The gate now waits for the preloaded Parker PNG to decode, two live backdrop frames, and font readiness before exposing the menu. Replaced two displaced photographic glitch copies with lightweight masked signal bars, added cursor-reactive hardware relighting and three depth tiers, and made the shared pointer loop event-driven so it sleeps after settling.
  - Mistakes/corrections: The previous menu exposed its HUD before the Parker bitmap had loaded, and its duplicate cyan/magenta probe plates could shear across pointer movement. The user clarified that menu preload, pointer depth, and glitch motion must be independent systems.
  - Worked: Cold-load browser capture shows the CSS-only gate before any probe image exists, the final menu releases only with a decoded 921px plate and rendered backdrop, Enter cannot bypass the gate, aggressive cursor motion keeps the base probe at full opacity, signal slices pause while the pointer is moving, all depth planes diverge correctly, and viewport overflow remains zero. Lint, production build, all ten tests, and diff checks pass.
  - Didn't work: A first keyboard-gate check happened after the prior preload had already completed; reloading and sending Enter within 90ms verified the real locked state.
  - Next-time rule: Never expose a photographic hero interface until the hero asset is decoded and its live backdrop has painted; keep pointer transforms, signal corruption, and readiness gating independently controlled.

- 2026-07-20 20:15 EDT — Full startup-menu pointer depth
  - Changed: Moved pointer capture from the Parker plate to the complete startup cover and added one parent requestAnimationFrame controller that drives shallow scene tilt plus far, mid, and near HUD planes through inherited CSS variables. Preserved a stronger nested probe response, the centered composition, every control, all copy, and the launch transition.
  - Mistakes/corrections: No implementation mistake remained in the final pass. The user expanded the accepted probe-only hover behavior to the entire menu, so the interaction scope changed without authorizing a visual redesign.
  - Worked: Opposite-corner browser checks produced opposite transforms for the cover frame, title, probe, and complete scene; the centered state remains identical; viewport overflow stays at zero; reduced motion resets every plane; lint, production build, all ten tests, and diff checks pass.
  - Didn't work: Combining a large screenshot and style dump in one browser-tool response exceeded the result budget once; a compact computed-transform check completed cleanly.
  - Next-time rule: Centralize high-frequency pointer motion in one parent animation frame and distribute depth with inherited CSS variables, keeping React state and component-local listeners out of the render loop.

- 2026-07-20 19:58 EDT — Parker 2.5D photographic probe rig
  - Changed: Replaced only the startup probe renderer with a sharp 921×928 transparent Parker spacecraft plate derived from the approved detailed reference. Built a live layered 2.5D rig with mouse parallax, independently offset shield/bus/array/boom depth masks, slow inertial drift, probe-only cyan/magenta signal slices, and brief side-mounted attitude-control puffs. Preserved the existing starfield, HUD, callouts, telemetry, progress, READY control, and transition without edits.
  - Mistakes/corrections: The previous model had an invented continuous central rocket plume and could not meet close-up detail expectations. The user explicitly allowed an animated image for the probe only and prohibited any UI change. The first chroma-removal command used unavailable `python`; rerunning the provided helper with `python3` succeeded.
  - Worked: The detailed alpha plate is 692 KB, the low-detail 3D probe is no longer loaded, the existing WebGL layer now renders only the live star/orbit background at a 1.5 DPR cap, all ten tests and the production build pass, local browser logs contain no errors, and exact 1280×720 QA confirms the live UI is unchanged while pointer motion produces subtle probe depth.
  - Didn't work: A Live2D or Spine runtime cannot animate a plain image by itself; both require authored model/skeleton data and texture atlases. The current Genshin homepage exposes a looping MP4 plus a canvas, not verifiable evidence that its homepage uses either runtime.
  - Next-time rule: When a hero subject needs photographic detail but a source web GLB is too small, isolate the subject only and animate it as a lightweight layered rig—never flatten the surrounding application UI.

- 2026-07-20 18:49 EDT — Restored live Parker launch interface
  - Changed: Reverted the unacceptable flattened-cover commit and rebuilt the approved fifth-image composition as independent live layers: the official NASA Parker GLB, native 2× WebGL canvas, pointer-driven 3D hover, restrained probe stutter, procedural dual thrusters, camera-anchored live star shader, 24 persistent magenta telemetry rows, detailed cyan rulers/targets/rails, four subsystem callouts, a sliced READY control, and the existing real loading/transit gate. Removed the gray pedestal and the separate BEGIN button.
  - Mistakes/corrections: The previous iteration used the reference artwork as the visible menu instead of decomposing it into UI and 3D systems. The user correctly rejected that as a generic image replacement and required a live probe, steady telemetry, 3D mouse response, and real interface controls.
  - Worked: Browser QA at 1280×720 proved there are zero startup images, one 2560×1440 WebGL canvas, four independent callouts, 24 live telemetry rows, no gray disk, no console warnings/errors, and a successful READY-to-black-hole transition. Lint, production build, and all ten tests pass.
  - Didn't work: The first spherical point-cloud star pass was too sparse in the fixed camera frustum, and the first enlarged pass exposed square point primitives. A camera-anchored procedural shader produced a full, soft-edged starfield without a texture or extra network asset.
  - Next-time rule: Translate a visual reference into an explicit layer inventory—3D subject, background, HUD, data, motion, and control—and verify that every interactive layer remains independently addressable before visual handoff.

- 2026-07-20 16:02 EDT — Parker cyber-cover recreation
  - Changed: Rebuilt the existing startup screen around the user-approved cover concept without introducing a separate pre-sequence. The real NASA Parker model is now larger and right-weighted; ORBITAL/LAB is the primary left-side identity; four labeled subsystem leaders, cyan orbital instrumentation, corner/tick framing, bottom readiness scale, outlined dataset plate, and intermittent magenta signal clusters recreate the supplied composition. Added transform/opacity-only title, label, orbit, node, leader, accent, and glitch motion with a complete reduced-motion fallback.
  - Mistakes/corrections: Legacy `globals.css` startup selectors were more specific than the new cover classes, reducing the subtitle to 6 px and leaving the old centered button geometry active. Browser-computed style inspection exposed both conflicts; the final rules now explicitly outrank or reset them.
  - Worked: Exact 1280×720 browser QA confirmed the final cover hierarchy, all four callouts, a visible live glitch frame, a 2× canvas, and a successful BEGIN-to-Lab transition. Lint, production build, and all ten tests pass.
  - Didn't work: Styling only the new class name was insufficient where a legacy element selector such as `.startup-mission-copy p` had higher specificity.
  - Next-time rule: Before visual tuning in this layered stylesheet, inspect computed styles for every key cover element and explicitly neutralize older startup geometry.

- 2026-07-20 15:18 EDT — Vimeo motion pass rollback
  - Changed: Removed the complete Vimeo-inspired neon acquisition gate, scanline/slice animations, acid-green verification chip, supporting tests, and reduced-motion rules. Restored the approved pre-Vimeo Parker mission startup exactly while preserving all earlier probe sharpness, NASA model, typography, callouts, and Lab behavior.
  - Mistakes/corrections: The user asked to “revert and undo the Vimeo video changes,” confirming that translating the reference into a new opening gate changed the accepted startup too much.
  - Worked: The three product files now match pre-Vimeo commit `504117e` byte-for-byte; the rollback is isolated and does not alter prior approved work.
  - Didn't work: Adding a prominent full-screen neon scan sequence was an unnecessary expansion from “use this video as a sample” and overrode the established startup hierarchy.
  - Next-time rule: Treat motion references as non-binding inspiration unless the user identifies specific effects to add; preserve an accepted screen's hierarchy by default.

- 2026-07-20 15:05 EDT — Block-2 motion-language startup pass
  - Changed: Inspected the user-provided Vimeo “Block-2” sequence frame by frame and translated its neon diagnostic gate, oversized scan typography, sparse black-space composition, registration card, scanlines, and hard-cut signal slices into an original Orbital Lab startup beat. Kept all effects CSS-only and startup-scoped, preserved the sharp 2× Parker renderer, added a full reduced-motion bypass, and left the main simulation renderer untouched.
  - Mistakes/corrections: The first lint run caught raw `//` text inside JSX children; converting those labels to string expressions fixed it. A shell health-check briefly used zsh's read-only `status` variable; it was immediately replaced with a task-specific variable.
  - Worked: Frame sampling at 0.7–16.9 seconds exposed the reference's actual motion grammar; local browser QA then confirmed a crisp acid-green acquisition gate, a readable dark mission-ready layout, a full 100% readiness state, and no blur or persistent scene effect. Lint, production build, and all ten tests pass.
  - Didn't work: Static screenshots alone would not have revealed the reference's sequence timing or its transition from diagnostic color field to sparse subject layout.
  - Next-time rule: For motion references, sample the full timeline before styling, then translate rhythm and hierarchy rather than copying the source's literal content.

- 2026-07-20 14:21 EDT — Retina cyber-mission startup refinement
  - Changed: Raised the isolated startup renderer from 1.25× to native 2× Retina density, restored the official Parker model's diffuse map to 2048 px while keeping the GLB at 559 KB, raised anisotropic filtering, and replaced continuous spin with a restrained survey drift. Added NASA-supported probe subsystem callouts, angular mission panels, rare cyan/magenta signal-corruption bursts, RGB title slices, technical button/table treatments, and a Space Grotesk + Oxanium typography system across startup and Lab. Refreshed the social card to match the completed cyber-mission design.
  - Mistakes/corrections: The first font-token pass placed `next/font` variable classes on `<body>` while `:root` aliases referenced them, producing an empty computed token and Times fallback; moving the generated classes to `<html>` fixed it. The first generated social card invented subsystem claims, so it was rejected and regenerated with only NASA-supported labels.
  - Worked: Live browser inspection proved the original 1.25× canvas on a 2× display, and the final canvas is 2560×1440 for a 1280×720 CSS viewport with no CSS filter. The startup shows 2 clear callouts at laptop width and 4 detailed callouts on wider screens, all signal motion disables under reduced motion, the startup renderer tears down after entry, computed fonts are correct in both screens, and lint/build/all 10 tests pass.
  - Didn't work: Root-scoped aliases cannot resolve body-scoped generated variables, and generated technical artwork cannot be trusted without a claim-by-claim review.
  - Next-time rule: Verify backing-buffer density and computed font tokens in the browser before styling around perceived sharpness, and audit every generated scientific label against primary sources before shipping.

- 2026-07-20 12:40 EDT — NASA Parker Solar Probe startup asset
  - Changed: Replaced the hand-built low-poly startup satellite with NASA VTAD's official Parker Solar Probe GLB, preserved all 39,245 triangles, deduplicated and WebP-compressed its embedded maps, and Meshopt-compressed the local derivative from 6.29 MB to about 475 KB. Added anisotropy limits, restrained studio lighting, a reduced-motion-safe slow survey turn, model-specific loading fallback, NASA credit/provenance, and a real model-render readiness gate.
  - Mistakes/corrections: The first inspection angle stretched the magnetometer boom vertically and the second faced the white heat shield directly into the camera; wide and standard desktop browser QA caught both before handoff. The accepted three-quarter angle exposes the shield, truss, foil, instruments, arrays, and boom without covering the title or entry control.
  - Worked: NASA's source page and media guidelines verified the asset's intended web/simulation use; the optimized model renders cleanly at 2048×1080 and 1440×900, the startup cannot finish before its first model frame, the startup renderer is destroyed after launch, only one main canvas remains, browser logs are clean, and lint/build/all ten tests pass.
  - Didn't work: A technically correct model can still look simplistic or compositionally broken when its longest axis is aligned to the screen or the heat shield is lit face-on.
  - Next-time rule: Stage real spacecraft models at a three-quarter angle that reveals their defining subsystems, and validate both the asset gate and final composition at wide plus standard desktop sizes.

- 2026-07-20 10:46 EDT — Full-canvas mission lab and NASA Eyes rendering pass
  - Changed: Replaced the light three-column dashboard with a dark full-canvas mission-control workspace, floating catalog/telemetry/timeline instruments, a tabbed object inspector, wide-screen readability rules, and a real-time 3D survey-probe readiness screen. Added JPL-derived oblate planet shapes, selected-object geometry detail, sun-aware atmosphere shading, and illuminated-side focus framing.
  - Mistakes/corrections: The initial fixed close-focus offset put the Sun directly behind Mercury and presented its night side; live browser QA caught it and the camera now frames orbiting bodies from a sunward/tangential direction. The user explicitly removed the earlier positional restriction and asked for a substantially different futuristic layout based on reference image two.
  - Worked: Lint, production build, all ten tests, exact 1440×900 and 2826×1464 browser inspection, tab interaction checks, one-screen wide Overview, startup teardown, font checks, and browser logs are clean. The main renderer still has no blur-heavy post-processing.
  - Didn't work: A universal diagonal camera offset is not suitable for orbiting targets because conjunction can place the Sun on the camera-body centerline.
  - Next-time rule: For planetary focus views, derive framing from the body's Sun-relative radial and tangent vectors, then verify the lit hemisphere and nearby-body composition at both standard and ultra-wide viewports.

- 2026-07-20 08:43 EDT — Major makeover correction
  - Changed: Replaced the conservative dark restyle with an unmistakably different lunar-instrument workspace: a light off-white application shell, floating rounded panels, black central universe viewport, wider modern catalog/inspector surfaces, Geist typography, teal instrument controls, and orange solar accents. Also corrected form metadata, the repository link, and a duplicate GLSL position declaration in the launch transition.
  - Mistakes/corrections: The first shadcn pass changed tokens, radii, and primitives but preserved too much of the prior visual language; the user explicitly said the result showed “no major changes.” During the corrective pass, the new font token initially resolved empty and fell back to Times; computed-style QA caught it and the tokens now resolve directly to Geist.
  - Worked: Exact-size 2826×1464 browser QA confirmed a 300/2066/420 catalog-scene-inspector composition, the inspector stays in bounds, the launch transition completes, browser logs are clean, and lint/build/all ten tests pass.
  - Didn't work: A component-library migration and subtle polish do not constitute a visual makeover when the information density, silhouette, panel treatment, and hierarchy remain recognizably unchanged. Relying on an inherited custom font token without checking its computed value also produced an unacceptable fallback.
  - Next-time rule: Before calling a major redesign complete, compare its first-glance silhouette at the user's exact viewport and verify computed fonts, responsive panel dimensions, and browser logs—not only source tokens and component primitives.

- 2026-07-20 08:40 EDT — Local development host
  - Changed: Started the Vinext development server for the current UI makeover on `http://localhost:3001/`; port 3000 was already occupied by another process.
  - Mistakes/corrections: None.
  - Worked: Confirmed the local route returns HTTP 200.
  - Didn't work: The pre-existing process on port 3000 did not answer the short HTTP health check, so a new server correctly selected the next free port.
  - Next-time rule: When the default development port is occupied, hand off the verified alternate Vinext URL rather than interrupting an unknown existing process.

- 2026-07-20 02:42 EDT — shadcn observatory interface makeover
  - Changed: Integrated a protected shadcn/ui foundation (CVA buttons, badges, cards, Radix tooltips, separators, and scroll areas), rebuilt the full interface skin as a quieter modern observatory system, and preserved the header/browser/scene/inspector/timeline geometry plus every simulation and data contract.
  - Mistakes/corrections: No user correction was needed. Repository-wide `tsc --noEmit` still reports only the pre-existing missing Cloudflare Worker ambient types, so verification used the clean ESLint run, Vinext production build, and ten source/runtime tests.
  - Worked: Manual shadcn integration avoided overwriting the Vinext-safe stylesheet setup; the UI renderer remains isolated from WebGL, and lint, production build, and all ten tests pass.
  - Didn't work: Blindly running the shadcn initializer was intentionally avoided because it could reintroduce the removed Tailwind import or replace the large project stylesheet.
  - Next-time rule: In this Vinext app, adopt shadcn as owned component source and CSS-variable contracts, never as a generator that may overwrite build-critical CSS.

- 2026-07-19 10:21 EDT — Installed Vercel Labs find-skills
  - Changed: Reviewed the skills.sh listing and complete upstream `SKILL.md`, then installed `vercel-labs/skills/skills/find-skills` globally at `~/.codex/skills/find-skills` with the system skill-installer.
  - Mistakes/corrections: None.
  - Worked: Confirmed the package contains only `SKILL.md`, verified its metadata and SHA-256 checksum, and left the Orbital Lab project source unchanged apart from this required scratchpad entry.
  - Didn't work: N/A.
  - Next-time rule: Inspect third-party skill instructions and bundled files before installing, then verify the installed metadata and activation path.

- 2026-07-19 10:16 EDT — Local development host
  - Changed: Started the Vinext development server at `http://localhost:3000/` for review of the probe loader and transition.
  - Worked: Confirmed the local route returns HTTP 200.
  - Next-time rule: Reuse the project’s `npm run dev` command and verify the requested local URL before handing it off.

- 2026-07-19 09:31 EDT — Probe-gated loader and black-hole transit
  - Changed: Rebuilt the startup experience around a detailed CSS-modeled OL–01 probe, real scene-readiness counter, persistent centered BEGIN gate, keyboard activation, and a short-lived spacecraft-POV WebGL transit with a cockpit HUD, event-horizon shadow, photon ring, lensed accretion-disk arcs, Doppler-asymmetric color, star streaks, and a whiteout-to-Lab handoff.
  - Mistakes/corrections: Native QuickTime access and every available local video decoder could not decode the supplied reference recording, so an exact frame-by-frame comparison was unavailable; local browser rendering and Sites source push were then blocked by the environment's URL/network policy. The user's non-negotiable interaction contract—probe, loading counter, user-clicked BEGIN, black-hole flight, white fade—was implemented directly and documented honestly.
  - Worked: The readiness gate no longer auto-dismisses; the transition exists only after BEGIN, caps DPR at 1.2, uses one shader draw call, honors reduced motion, and passes lint, production build, all ten tests, and source diff checks.
  - Didn't work: The sandbox denied local port binding, browser injection, and the Sites Git host, so a live visual QA/deployment pass could not be completed in this session despite the validated build.
  - Next-time rule: When an exact motion reference cannot be decoded, preserve every explicit interaction beat, document inference boundaries, and never weaken the asset-readiness gate to imitate timing.

- 2026-07-19 02:37 EDT — Continuous asteroid playback, compact inspector, and Mercury map repair
  - Changed: Kept the asteroid belt shader uniforms stable while orbit spacing changes, updating the spacing value in place so simulation-date motion continues; widened and reorganized the inspector into readable two-column groups with a non-scrolling compact-height layout; and replaced Mercury's damaged half-blank JPEG with NASA MESSENGER PIA17386 at an optimized 2048×1024 resolution.
  - Mistakes/corrections: The first stable-uniform implementation read `ref.current` during render and failed the React refs lint rule; it was replaced with a one-time state initializer before final validation. The user clarified that slider interaction must never stop belt motion, and that the object inspector must be readable without scrolling.
  - Worked: Direct asset inspection exposed the Mercury defect before changing lighting or UV code; all other major-planet maps were visually checked for comparable blank/cut regions; lint, production build, and all ten tests pass.
  - Didn't work: Recreating the shader's uniform object from `orbitSpacing` made animation state vulnerable to a React/R3F prop refresh; a render-time ref read was not an acceptable workaround.
  - Next-time rule: Keep live shader uniform containers stable across UI state changes, mutate their values in effects/frames, and inspect source imagery before diagnosing a globe artifact as lighting or UV mapping.

- 2026-07-19 01:43 EDT — Readiness-gated sci-fi startup sequence
  - Changed: Added a full-screen, responsive Orbital Lab loading interface based on the supplied sci-fi reference; preloads every image surface in parallel; waits for texture completion, Gaia catalog parsing, and three rendered WebGL frames; and starts the workspace deselected at its overview camera.
  - Mistakes/corrections: The first timing ref called `performance.now()` during render and failed React's purity rule; timing capture was moved into an effect before the final validation pass.
  - Worked: The loader remains compositor-animated while scene work completes, reports real texture stages, blocks interaction until the scene is assembled, honors reduced motion, and passes lint, production build, and all nine tests.
  - Didn't work: Treating dynamic import completion as scene readiness would still reveal the Sun and belt before mapped bodies and the Gaia field.
  - Next-time rule: A WebGL startup screen may exit only after network assets, synchronous scene preparation, catalog parsing, and multiple complete render frames have all finished.

- 2026-07-18 23:07 EDT — Published finalized small-body texture update to GitHub
  - Changed: Pushed the already-validated commit `54ae458` (mission-derived Ceres/Pluto/Vesta maps plus seamless observation-constrained small-body surfaces) to `origin/codex/netlify-vinext-deployment`.
  - Mistakes/corrections: None; the user explicitly requested the final GitHub update.
  - Worked: Confirmed a clean worktree and authenticated GitHub session before pushing; remote advanced from `b5d04b5` to `54ae458`.
  - Didn't work: N/A.
  - Next-time rule: Push the exact validated commit from a clean worktree and report the branch and commit unambiguously.

- 2026-07-18 22:56 EDT — Source-appropriate small-body surfaces
  - Changed: Replaced the tiled small-body texture generator with continuous sphere-space noise; added optimized NASA mission-derived global maps for Ceres, Pluto, and Vesta; constrained unmapped bodies to low-contrast observed color/albedo, including Haumea's known dark-red region; and labeled the visual basis in the inspector.
  - Mistakes/corrections: The earlier 256×128 generator sampled fixed 11×9 pixel blocks and invented crater locations, producing rectangular wrapping and polar pinwheels that the user correctly identified as unrealistic.
  - Worked: Unit-sphere sampling closes the longitude seam and converges at the poles by construction; using mapped imagery only where it exists avoids overstating scientific knowledge; lint, production build, and all eight tests pass.
  - Didn't work: Treating every small body as if it had a detailed global surface map created false precision and unattractive repeated panels.
  - Next-time rule: Separate mission-mapped surfaces from unresolved observation-constrained illustrations, and never generate equirectangular terrain from screen-aligned pixel blocks.

- 2026-07-18 22:32 EDT — Larger irregular close-up asteroid sprites
  - Changed: Enlarged nearby representative belt particles, replaced circular point sprites with deterministic irregular rocky silhouettes, and added directional surface shading plus a restrained crater cue while preserving the single GPU draw call.
  - Mistakes/corrections: The previous visibility fix kept particles present at close range, but the user clarified that their small round appearance still blended with the star field.
  - Worked: Screen-space procedural rocks distinguish the belt from stars without adding 1,400 meshes; lint, the production build, and all eight tests pass.
  - Didn't work: Individual modeled meshes were not necessary for this scale and would have undermined the established CPU/GPU budget.
  - Next-time rule: Make close belt samples opaque, irregular, and surface-shaded before considering per-object geometry.

- 2026-07-18 22:15 EDT — Small-body lighting and close-belt visibility fix
  - Changed: Corrected double color-space conversion in generated small-body textures; added restrained texture-preserving nightside fill, retuned Sun falloff, enlarged the small-body visibility curve, made belt points grow modestly at close camera distance, and changed locating pulses to start dark and run only from Object Browser selection.
  - Mistakes/corrections: The original selection API fired the three-second glow for direct scene clicks and focus actions; the user clarified that only Object Browser selection may trigger the individual-object pulse.
  - Worked: Fixing sRGB encoding addressed the actual dwarf-surface darkness; distance-aware point sizing fixed close belt disappearance without adding meshes or another shading mode; lint and all eight tests pass.
  - Didn't work: Treating the unlit belt as a Sun-lighting issue would not have changed it, because its shader never samples scene lights.
  - Next-time rule: Diagnose whether a dark element is lit geometry, an emissive texture, or an unlit shader before changing global lighting.

- 2026-07-18 22:18 EDT — Dwarf worlds, main belt, and scene-layer controls
  - Changed: Added five NASA-recognized dwarf planets, JPL SBDB epoch/mean-motion propagation, Vesta/Pallas/Hygiea, a 1,400-point single-draw-call asteroid belt with Kirkwood gaps, procedural wrapped small-body surfaces, selectable inspectors, category visibility/locate controls, a persistent empty inspector, Space playback, more chronological rates, and brighter ambient fill.
  - Mistakes/corrections: Two source-contract tests still encoded the retired disappearing-inspector and three-rate requirements; updated them to assert the new behavior and added small-body/belt coverage.
  - Worked: One GPU belt draw call, demand rendering, generated low-memory textures, and retained visibility scaling kept the feature scoped; lint and all seven tests pass.
  - Didn't work: Legacy tests failed once because their expected UI/rate contracts were intentionally superseded.
  - Next-time rule: When a request explicitly changes an interaction contract, update its source-level regression assertion in the same patch as the implementation.

- 2026-07-18 20:37 EDT — Removed all solar ray graphics
  - Changed: Removed the full `SunRays` billboard, vertex/fragment shaders, additive-blending imports, scene insertion, scientific-asset description, and positive regression assertions; restored the Sun scene exactly to its clean pre-ray source while preserving larger planet radii and calendar playback.
  - Mistakes/corrections: The first rollback stopped at the subtler yellow-ray version. The user's screenshot clarified that "original" meant no yellow radial lines or separate solar glare layer at all.
  - Worked: Comparing the Sun scene directly with the pre-ray commit gave an exact rollback target; a negative regression test now prevents the ray shader from returning.
  - Didn't work: Treating "revert" as only one commit back was too literal after multiple iterations had modified the same feature.
  - Next-time rule: For a multi-iteration rollback, use the screenshot and feature history to identify the last accepted state, then verify the affected component matches it exactly.

- 2026-07-18 20:17 EDT — Rolled back intensified solar graphics
  - Changed: Reverted the complete Space Engine-style two-layer Sun revision and restored the immediately preceding published single-plane solar glare implementation; larger planet visibility and calendar playback rates were preserved.
  - Mistakes/corrections: The intensified follow-up still did not satisfy the user, who asked to remove the changes and return to the original prior state rather than continue tuning.
  - Worked: A source-control revert restored the exact previous implementation without manually reconstructing shader code or disturbing unrelated features.
  - Didn't work: Iterating further on an explicitly rejected visual direction would have compounded the mismatch.
  - Next-time rule: When the user asks to revert a just-delivered visual revision, restore the exact preceding published state first and do not reinterpret the rejected design.

- 2026-07-18 18:05 EDT — Larger overview planets, calendar playback, and solar rays
  - Changed: Enlarged all eight overview planets with a monotonic visibility curve that preserves their size order; replaced numeric day-rate playback with exact 24-hour, six-calendar-month, and one-calendar-year options; added a single-plane distance-aware Sun shader for long rays, corona, and restrained glare.
  - Mistakes/corrections: The prior alias-safe one-day/sec ceiling conflicted with the user's newer request for calendar-scale playback, so the latest instruction now governs while absolute-date orientation remains deterministic.
  - Worked: Calendar clamping handles leap days and unequal month lengths; the solar effect uses one additive two-triangle draw call instead of a full-screen compositor; lint, build, diff validation, and all six tests pass.
  - Didn't work: A high-speed calendar rate cannot prevent perceptual spin aliasing on a 60 Hz display, although each rendered orientation remains derived from the correct simulation timestamp.
  - Next-time rule: Express calendar-scale playback as semantic month interpolation from a monotonic anchor, and implement localized glare in scene geometry rather than blur-heavy post-processing.

- 2026-07-18 16:36 EDT — Infinite NASA/Gaia deep-space background
  - Changed: Removed the Explore grid, replaced the shallow 2,500-star shell with 16,000 Gaia DR3 catalog points in a camera-centered depth volume, and added NASA SVS's 4K Milky Way map as a zero-blur infinite background aligned to the J2000 ecliptic frame.
  - Mistakes/corrections: The catalog contract test still asserted the retired 2,500-row limit and failed once; it was updated to verify the new 16,000-row catalog, infinite-star shader, NASA asset, and absence of the grid. The user corrected the old spherical-room treatment by requesting a space background that cannot reveal its enclosure.
  - Worked: One star draw call plus one background texture kept the scene lightweight; direct rotation and maximum zoom-out showed no shell parallax or grid, browser logs were clean, and lint/build/all six tests passed.
  - Didn't work: Reusing a stale browser error tab was blocked, so the established fresh-tab recovery rule was applied. The runtime also did not support its documented `networkidle` wait; a normal load-state check worked.
  - Next-time rule: Treat distant astronomy as an infinity-anchored directional field at Solar System camera scales, and update source-contract tests whenever a scientific dataset's sampled scope changes.

- 2026-07-18 14:58 EDT — Uniform selected-object callout sizing
  - Changed: Removed projected-body scaling from `SciFiCallout`; every planet and the Sun now use a fixed 132×42px panel, 13px object name, and a longer 30px centered stem.
  - Mistakes/corrections: The previous distance-aware design made HUD typography depend on planet size and camera pitch. The user clarified that every tag must remain uniformly readable throughout.
  - Worked: Earth and Jupiter rendered with identical callout dimensions; a real downward camera pitch kept the panel at 132px and the name at 13px; the longer stem remained centered above the reticle; lint, build, and all six tests passed.
  - Didn't work: Projected planet diameter is useful for world-space geometry but is the wrong input for screen-space educational text.
  - Next-time rule: Keep HUD text at fixed screen-space dimensions and solve body clearance with connector geometry, never typography scaling.

- 2026-07-18 14:43 EDT — JPL-synchronized planet rotation and clock correction
  - Changed: Replaced rounded signed periods with JPL NAIF pck00011 J2000 prime-meridian rates for all eight planets, including Mercury/Mars/Neptune periodic terms; normalized retrograde pole rendering to avoid a double inversion.
  - Changed: Replaced renderer-supplied delta accumulation with a monotonic wall-clock driver, made the driver run before planet updates, and limited playback to alias-safe 1-hour/sec, 6-hours/sec, and 1-day/sec rates.
  - Mistakes/corrections: The first scientific-rate pass still trusted React Three Fiber's demand-loop delta; live testing showed the visible date advancing too quickly, so the clock was anchored to `performance.now()` instead.
  - Worked: Default playback advanced one day in roughly four real seconds, maximum playback followed elapsed wall time, pause remained fixed across a wait and a real camera drag, and all six tests/build/lint passed.
  - Didn't work: Rates such as 16–365 days/sec cannot show correct rotation direction on a 60 Hz display because fast planets cross too much longitude between frames.
  - Next-time rule: Drive simulation time from a monotonic real-time anchor and keep interactive spin playback below the fastest body's temporal-alias threshold.

- 2026-07-18 14:25 EDT — Clean centered marker and larger planet title
  - Changed: Replaced the angled left-side leader and corner joint with a centered vertical stem and diamond; increased the planet-name type from 9px/650 to 11px/700 without enlarging the panel.
  - Mistakes/corrections: Centering only the panel still left the decorative leader visually off-axis. The user correctly called out that the marker remained unclean because its line did not point to the planet center.
  - Worked: The panel, stem, diamond, reticle, and planet now share one vertical axis; the close Mars view is visibly cleaner; browser logs are clean; lint, five tests, build, private publish, and hosted handoff succeeded.
  - Didn’t work: A diagonal leader can remain compositionally unbalanced even when its destination panel is mathematically centered.
  - Next-time rule: Treat the panel, connector, terminal marker, and selected body as one alignment system; all primary geometry must share the same center axis.

- 2026-07-18 13:40 EDT — Published current Orbital Lab site
  - Changed: Committed and published the validated focus, callout, sizing, and performance updates as a private hosted version; opened the live site for review.
  - Mistakes/corrections: The hosting source token uses HTTP Basic header encoding despite its generic header-mode label; the initial Bearer/raw-header attempts were rejected before the supported form succeeded.
  - Worked: The exact committed source, standard Vinext build archive, private deployment, and browser handoff all succeeded.
  - Didn’t work: The Netlify build output cannot be used for this project’s Sites package because it replaces the worker entrypoint; rebuilding with the normal Vinext target restored the required deployment artifact.
  - Next-time rule: For Sites publishing, package only the normal Vinext deployment build and use the issued repository credential in its documented HTTP-header-compatible form.

- 2026-07-18 13:31 EDT — Centered selected-object callout panel
  - Changed: Centered the callout panel at 50% of the planet-anchored wrapper and rebuilt the left leader geometry to meet the centered panel cleanly.
  - Mistakes/corrections: The previous distance-scale fix preserved the original 37-pixel rightward panel offset. The user clarified that the bubble itself should be centered over the planet.
  - Worked: Panel centering is now expressed directly with `left: 50%` and `translateX(-50%)`; scaling and reveal/dismiss behavior remain unchanged; lint, five tests, standard build, and Netlify build pass.
  - Didn’t work: Centering the wrapper was insufficient because the panel had an additional internal left offset and the assembly translation shifted it right.
  - Next-time rule: Center the visible panel—not merely its containing HUD assembly—on the selected body, then route decorative leader geometry around that invariant.

- 2026-07-18 13:20 EDT — Distance-aware selected callout scale
  - Changed: The selected-object callout now measures the body’s projected screen diameter and scales the complete panel/leader/anchor between 56% and 100%, staying compact in the overview and full-sized during close focus.
  - Mistakes/corrections: The first selected-only callout used one fixed screen size, so it looked correct close up but overwhelmed a distant planet. The first adaptive pass also needed an explicit invalidation after its DOM mounted under demand rendering.
  - Worked: Live comparison measured 0.560 scale in the overview and 0.996 during Earth focus; the close composition remains intact, browser logs are clean, and lint, five tests, standard build, and Netlify build pass.
  - Didn’t work: Relying only on the initial demand-render frame left the newly mounted HTML callout at its default scale until the next camera interaction.
  - Next-time rule: Size world-space HUD elements from projected object extent with readable clamps, and explicitly invalidate once when demand-rendered DOM overlays mount.

- 2026-07-18 13:31 EDT — Interruptible focus transition and selected-only sci-fi callouts
  - Changed: OrbitControls now cancels only the automatic camera lerp on the first manual rotate/zoom input, preserving the focused object and its ongoing positional tracking.
  - Changed: Replaced always-visible planet name sprites with one compact selected-object HUD callout, including a leader line, anchor diamond, scan/reveal treatment, and a restrained dismiss animation.
  - Mistakes/corrections: The first callout phase effect updated React state synchronously and failed the hooks lint rule; moving the phase update into managed timers preserved the exit animation and passed lint.
  - Worked: Immediate rotation after Focus remained “Camera locked” both immediately and after three seconds; only the selected Mars callout remained; browser logs were clean; lint, five tests, standard build, and Netlify build passed.
  - Didn’t work: The initial synchronous effect implementation was functionally plausible but violated the repository’s hook discipline.
  - Next-time rule: Make automatic camera framing interruptible by manual input without clearing selection or target tracking, and keep world-space labels selected-only.

- 2026-07-18 13:04 EDT — Visibility scale and demand-render performance pass
  - Changed: Replaced true relative overview radii with a monotonic 0.47-power visibility curve (Mercury 0.306 through Jupiter 1.480) and a reduced 2.4-unit Sun while preserving NASA radii in the data/inspector.
  - Changed: Switched the 3D canvas to demand rendering, moved simulation-time advancement into the render loop with UI date synchronization at 4 Hz, capped DPR at 1.5, replaced HTML labels with cached canvas-texture sprites, made Sun/stars static, reduced Gaia points, orbit samples, geometry segments, and texture anisotropy.
  - Mistakes/corrections: The previous session treated true relative body radii as a permanent requirement. The user explicitly reversed that decision to prioritize overview visibility; the latest instruction now governs the display scale.
  - Worked: Canvas workload fell from 2,243,940 to 1,261,093 pixels per frame (43.8% fewer), HTML scene labels fell from 9 to 0, playback advanced correctly at 16 days/sec, pause worked, Netlify and standard builds passed, lint passed, and all five tests passed.
  - Didn’t work: The first sprite-label pass still used distance attenuation, making labels effectively invisible in the overview; switching to fixed-screen-size sprites corrected it.
  - Next-time rule: Preserve scientific values in data, but use a clearly disclosed monotonic visibility scale when whole-system legibility is the explicit priority.

- 2026-07-18 12:31 EDT — Reviewed Netlify runtime-skip variable
  - Changed: No source changes; verified `NETLIFY_NEXT_PLUGIN_SKIP=true` is correctly set for all scopes and deployment contexts.
  - Next-time rule: For a build-time framework override, confirm the variable is not secret and applies to production plus previews.

- 2026-07-18 12:27 EDT — Diagnosed repeated Netlify `.next` deployment
  - Changed: No source changes; confirmed the repeated `.next` error is expected while Netlify deploys `main`, because the Netlify configuration currently exists only in the unmerged draft PR branch.
  - Next-time rule: Verify the deployed Git branch contains the hosting configuration before interpreting a repeated provider error as a failed fix.

- 2026-07-18 12:12 EDT — Published Netlify-ready update to GitHub
  - Changed: Created and pushed `codex/netlify-vinext-deployment` at `0bba9ad`; opened draft PR #1 targeting `main`.
  - Worked: GitHub authentication, branch push, and PR creation succeeded after lint/tests and the Netlify-specific build had been verified.
  - Next-time rule: Use a reviewable branch and draft PR for broad application plus deployment changes; the user must merge it to update Netlify's production branch.

- 2026-07-18 12:07 EDT — Clarified Git deployment requirement
  - Changed: No project files changed; confirmed Netlify can only build the last commit pushed to its connected repository.
  - Next-time rule: After changing deployment configuration in a Git-connected project, remind the user to commit and push before retrying the remote deploy.

- 2026-07-18 12:05 EDT — Clarified Netlify environment-variable entry
  - Changed: No project files changed; clarified the exact Netlify key, value, and deployment scopes.
  - Next-time rule: When asking a user to add a deployment variable, always state the key and value as separate fields and name the applicable scopes.

- 2026-07-18 12:02 EDT — Configured Vinext for Netlify deployment
  - Changed: Added a Netlify-only Nitro adapter path, `build:netlify` script, Netlify build configuration, Node 22 pin, and generated-output exclusions. The existing Cloudflare development/production build remains unchanged.
  - Changed: Removed an unused Tailwind CSS import that prevented the Nitro/Vite build from resolving the CSS package; the app uses no Tailwind directives or utilities.
  - Mistakes/corrections: Initial Netlify configuration used a generic Nitro `.output/public` publish path. The verified Netlify preset writes public assets to `dist` and its function bundle under `.netlify/functions-internal`, so the publish directory was corrected to `dist`.
  - Worked: `NETLIFY=true npm run build:netlify` completes and emits the Netlify function bundle; `npm run lint`, `npm test`, and all five tests pass.
  - Next-time rule: For Vinext on Netlify, use Nitro with the `netlify` preset and explicitly disable Netlify's auto-detected Next.js runtime in the provider UI.

- 2026-07-18 11:42 EDT — Investigated Netlify production plugin failure
  - Changed: No source or deployment configuration changed; confirmed there is no Netlify configuration in the repository and the Vite build explicitly loads Cloudflare Workers/Vinext plugins.
  - Worked: Narrowed the likely class of failure to hosting-runtime/plugin incompatibility rather than application code.
  - Didn’t work: The user-provided error summary does not include the plugin name or failing log line, so a safe compatibility fix cannot be selected yet.
  - Next-time rule: Never replace a deployment plugin based on an abbreviated dashboard error; first capture the named plugin and its first stack/error line.

- 2026-07-18 11:35 EDT — Netlify deployment guidance
  - Changed: No project files or deployment state changed; reviewed the app's Vinext/Workers-style build and current Netlify deployment guidance.
  - Worked: Identified Git-connected continuous deployment as the appropriate path for ongoing development, with automatic builds and pull-request previews.
  - Next-time rule: For a maintained application, recommend a Git import over repeated folder uploads; validate framework/runtime compatibility before configuring a new hosting provider.

- 2026-07-18 11:27 EDT — Unified body scale and simulation-synchronized rotation
  - Changed: Replaced the separate planet/Sun display constants with one 140,000-km-per-scene-unit conversion used by every body; updated the scale disclosure and scientific provenance.
  - Changed: Planet axial phase now derives from simulation date plus each signed rotation period relative to J2000, so rotation stops when the date is paused and responds correctly to timeline play/jumps.
  - Mistakes/corrections: The prior scene preserved true ratios only among planets and intentionally reduced the Sun; the user correctly identified that this made Jupiter and Saturn appear nearly stellar in size. The latest requirement overrides that earlier overview compromise.
  - Worked: NASA values produce Sun 5.000, Jupiter 0.499, Saturn 0.416, and Earth 0.0455 scene units—Sun/Jupiter 10.013 and Jupiter/Saturn 1.201. Focus distance and camera near/minimum distances were retuned for the smaller accurate planets. Build, lint, five tests, diff check, and the live HTTP preview pass.
  - Didn’t work: A separately reduced Sun was educationally misleading even though the planet-to-planet ratios were correct.
  - Next-time rule: All body diameters must use one shared physical scale; compress orbital distance only and keep small planets usable through hit targets, labels, and closer focus framing.

- 2026-07-18 11:13 EDT — Removed blur and shifted the scene to a 60-FPS rendering budget
  - Changed: Removed the entire full-screen post-processing chain (depth of field, bloom, SSAO, vignette, and SMAA), restored fixed Retina-density rendering with native WebGL antialiasing, and removed the oversized solar glow.
  - Changed: Replaced physical materials with lighter standard materials, reduced sphere/ring tessellation and texture anisotropy, simplified the solar shader, limited atmospheric shells to Earth/Venus, and render the 4,000 brightest Gaia rows instead of all 6,000.
  - Mistakes/corrections: The DPR-1 stability fix caused Retina upscaling blur, while retained cinematic effects still cost multiple full-scene passes. The user clarified that zero blur and maximum FPS are more important than those effects. A context-poor reverse lockfile patch briefly matched repeated sections; it was immediately corrected using unique surrounding context, leaving the lockfile clean.
  - Worked: Browser measurement confirmed the old canvas buffer was half the display density (745×753 at DPR 2); the new default buffer is native density (1288×1106 for a 644×553 canvas). Large-viewport idle/drag QA is sharp with no browser warnings; build, lint, five tests, and diff check pass.
  - Didn’t work: Depth of field and bloom were fundamentally incompatible with the requested vector-clean visual language; DPR 1 was stable but visibly soft on Retina.
  - Next-time rule: For this project, begin with native antialiasing and no full-screen compositor; add an effect only if it preserves edge sharpness and a measured 60-FPS budget.

- 2026-07-18 10:46 EDT — Fixed black canvas and camera-rotation stutter
  - Changed: Removed runtime DPR switching, fixed the Canvas to DPR 1, disabled full-resolution MSAA in the post-processing composer, halved the normal-pass resolution, and added lightweight SMAA edge smoothing.
  - Mistakes/corrections: The previous visual pass assumed AdaptiveDpr and four-sample composer MSAA would improve performance; the user’s recording showed that the combination exhausted/reallocated large render targets, blacking the WebGL scene during and after camera movement.
  - Worked: Reproduced the black canvas at the supplied 2826×1464 size, then verified the fixed idle scene and a real left-button camera drag at that same viewport with no black frame or browser rendering errors. Build, lint, five tests, and diff check pass.
  - Didn’t work: The original adaptive-resolution approach was unstable when combined with several full-screen post-processing buffers on large/high-DPI canvases.
  - Next-time rule: Establish and test a deterministic framebuffer budget at the largest supported viewport before adding adaptive DPR or multi-sampled post-processing.

- 2026-07-18 10:35 EDT — Scientific textures, proportional planets, and survey-driven space
  - Changed: Replaced all eight flat-color planets with NASA/JPL or NASA/GSFC cylindrical surface maps, true inter-planet radius ratios, NASA axial tilts, textured physical materials, restrained atmospheric rims, procedural rings for Saturn and Uranus, and a dynamic granular Sun.
  - Changed: Replaced random decorative stars with 6,000 Gaia DR3 sources transformed from equatorial to ecliptic coordinates; added subtle SSAO, autofocus depth of field, bloom, vignette, ACES tone mapping, and adaptive pixel ratio.
  - Mistakes/corrections: The first Earth asset was JPL topography and read too much like a reference map; visual inspection caught it and it was replaced with NASA Blue Marble satellite imagery. A standalone TypeScript check also generated an untracked incremental cache, which was removed. No user correction was needed.
  - Worked: Build, lint, five tests, local HTTP checks, all eight texture requests, and the Gaia catalog request pass; texture/source provenance is documented in `public/SCIENTIFIC_ASSETS.md`.
  - Didn’t work: Repository-wide `tsc --noEmit` is still blocked by pre-existing missing Cloudflare Worker ambient types; it reported no errors in the new scene files.
  - Next-time rule: Inspect scientific imagery for both provenance and production suitability before adopting it as a globe surface.

- 2026-07-18 09:31 EDT — Replaced ring-like planet selection marker
  - Changed: Removed the continuous selected-object ring and added a cyan, camera-facing four-corner HUD reticle for planets and the Sun; Saturn receives additional clearance around its physical rings.
  - Mistakes/corrections: The prior selection marker resembled a physical ring and visually conflicted with Saturn; the screenshot also showed how it could make Mars appear ringed.
  - Worked: The bracket reticle remains visually separate from planetary anatomy, ignores raycasting, and retains the existing emissive and label selection cues. Build, lint, tests, diff check, and the live preview pass.
  - Didn’t work: A continuous equatorial selection ring was not semantically neutral across differently shaped objects.
  - Next-time rule: Use screen-facing HUD brackets—not object-like geometry—for universal celestial-object selection feedback.

- 2026-07-18 09:20 EDT — Corrected camera drag, focus persistence, and grid contrast
  - Changed: Empty-space deselection now requires a primary-button press/release within a four-pixel movement threshold, so camera drags do not hide the inspector.
  - Changed: Rotation and zoom no longer release camera focus; only selecting elsewhere or clearing selection releases the tracked target. Unselected orbit paths and the reference grid are brighter.
  - Mistakes/corrections: The earlier implementation assumed manual camera interaction should release focus and relied on a raw background click. The user clarified that focus must persist and only an intentional left click may deselect.
  - Worked: Decorative orbit/grid raycasting is disabled, the build and lint pass, all four tests pass, and the development preview returns HTTP 200.
  - Didn’t work: The previous raw background click handler could not distinguish a click from the pointer release after an OrbitControls drag.
  - Next-time rule: Define selection semantics with an explicit pointer-button and movement threshold before wiring scene-wide click targets.

- 2026-07-18 07:53 EDT — Added tracked focus, deselection, and Sun profile
  - Changed: Camera focus now follows moving planets, manual orbit input releases the lock smoothly, empty-space clicks clear all selection UI, and the Sun is selectable under a Stars group with NASA-aligned composition, activity, and interactive layer data.
  - Changed: Added restrained counter-up, meter-fill, composition-fill, focus-status, and inspector-fade effects with reduced-motion support.
  - Mistakes/corrections: Claiming the stale browser error tab triggered a navigation policy block; opening a fresh in-app tab recovered the preview. No user correction was needed.
  - Worked: Production build, lint, four tests, diff check, and the live development URL all pass; the in-app preview is left open at port 3000.
  - Didn’t work: The stale port-3001 error page could not be repurposed directly.
  - Next-time rule: When an in-app preview tab has become a generated browser error page, open a fresh tab for the active localhost URL.

- 2026-07-18 01:50 EDT — Restarted local development host
  - Changed: Started the existing development server at `http://localhost:3000/`.
  - Mistakes/corrections: None.
  - Worked: The original port was available again; HTTP verification returned 200 and the Orbital Lab title.
  - Didn’t work: The prior preview process was no longer active.
  - Next-time rule: Recheck the known local preview URL before starting a replacement server.

- 2026-07-18 01:45 EDT — Expanded planet education inspector
  - Changed: Added compact NASA-aligned profiles for all eight planets covering composition, day/year length, temperatures, seasons, winds, signature storms, and interactive interior layers.
  - Mistakes/corrections: None; no user corrections were needed.
  - Worked: Native HTML/CSS layer diagrams support hover, click, and keyboard focus while matching the existing instrument-panel theme; the production build and all three tests pass.
  - Didn’t work: The retired NSSDC fact-sheet URLs were unavailable, so current NASA Science world profiles were used as the primary source.
  - Next-time rule: Keep educational data separate from orbital-mechanics data and label rounded atmospheric composition values explicitly.

- 2026-07-18 01:10 EDT — Started local app preview
  - Changed: Created the scratchpad and launched the existing vinext development server at `http://localhost:3001/` because port 3000 was occupied.
  - Mistakes/corrections: None.
  - Worked: HTTP verification returned 200, and the in-app browser rendered the Orbital Lab interface.
  - Didn’t work: The preferred port 3000 was unavailable; automatic fallback to 3001 worked.
  - Next-time rule: Verify the actual bound port from server output before opening a preview.

## Mistakes & Corrections

- [assumption] [tests] “Paused” is not a valid Sun fallback for CameraRig; use the focused orbiting body's rendered position unless the focused object is actually the Sun, and cover both paths with regression tests.
- [style] [scope] Do not reuse a panel rail pseudo-element for empty-state copy or position decorative labels outside bounded controls; use semantic content inside the panel to prevent responsive overlap.
- [perf] Constrained-device optimization must reduce fragment load and scene population together: disable MSAA, hold DPR at 1, lower catalog/belt instances, cap playback, and decouple React date updates from the per-frame Three clock.

- [scope] [style] A Lab UI makeover must remain static when requested: match the startup's cyber-mission visual language through layout, type, surfaces, and states without adding new animation systems or touching the scientific renderer.
- [style] [tests] Replacing a generic native selector requires a branded control with visible focus, Arrow/Home/End navigation, Escape handling, focus restoration, and a regression assertion that the native `<select>` is gone.

- [scope] [style] The latest direction fully removes probe exhaust flames; do not retain, reposition, or restyle any plume unless the user explicitly requests propulsion again.
- [style] [perf] Probe subsystem tags should use translucent angular cyan screen geometry with readable content and short randomized magenta/cyan pixel tears; avoid opaque boxes, dense full-card patterns, and continuous glitch animation.
- [perf] [style] Reducing renderer constants without removing the continuously composited startup workload did not materially lower CPU/GPU use, and the hard-clipped CSS exhaust read as a flat trapezoid. Performance fixes must remove active renderers/large compositor effects and the exhaust must be feathered with no visible polygon edge.
- [scope] [style] The preloader and main menu must never be visible together; keep the decoded menu mounted but visually and accessibly concealed until the preloader has fully unmounted.

- [style] [perf] The whole-menu 3D tilt/parallax system is superseded; cursor movement must create a local fluid wake with brief chromatic displacement, while every interface layer remains perfectly stable at rest.
- [perf] A demand-rendered Canvas still consumes continuously if a helper invalidates every display frame; cap startup star animation explicitly, stop it in hidden tabs, and preserve full-rate rendering only where simulation playback or direct interaction requires it.

- [style] [perf] The central motherboard figure was visually generic and added needless loader CSS; prefer typography, spatial data corridors, scan fields, and diagnostic motion for this product's preload language.
- [style] [perf] Clipped full-image depth copies can appear to flip or tear under nested 3D transforms; keep the Parker subject to one photographic plate and create depth through bounded translation, relighting, and shared annotation motion.
- [scope] Probe callouts must remain visually attached to the moving spacecraft; drive their pointer translation and idle drift from the same rig timing instead of a general UI parallax plane.

- [perf] [style] Do not render displaced full-image glitch duplicates on a pointer-tilted hero; they shear against parallax and amplify flicker. Use independent masked signal accents, and hide or pause those accents during active pointer movement.
- [perf] [scope] The Parker menu must remain covered by a lightweight preloader until the plate is decoded, the backdrop has painted, and fonts are ready; preloading the request alone does not guarantee an attractive first visible frame.

- [scope] [style] The user permits a high-resolution animated image treatment for the Parker probe only; keep the surrounding startup HUD, telemetry, callouts, starfield, progress, and READY control structurally live and visually unchanged.
- [style] [assumption] The prior bus-side Parker plume placement was visually wrong for this hero composition. Anchor the travel exhaust behind the white rear/heat-shield assembly identified by the user, never through the array, bus face, or FIELDS boom; keep the probe plate undistorted by cursor wake.

- [scope] [style] Never replace an interactive startup/menu with a flattened reference image; decompose the reference into independent live 3D, HTML/CSS HUD, controls, and motion layers unless the user explicitly asks for a static image treatment.

- [style] In the layered startup CSS, legacy `.startup-mission-copy p` and `.startup-begin-wrap` rules can override new cover styling; verify computed font size and geometry, then reset `top`/transforms or use a more specific selector.

- [scope] A supplied motion reference does not authorize a new full-screen sequence by itself; preserve the accepted composition unless the user explicitly requests named effects.

- [tooling] In zsh, never use reserved/read-only names such as `status` for task variables; use a descriptive task-specific name.

- [style] [tooling] When `:root` typography tokens reference `next/font` variables, apply the generated variable classes to `<html>`; body-scoped variables cannot resolve root-scoped aliases and silently fall back to Times.

- [style] [tests] Do not accept a model's default or axis-aligned presentation; inspect real spacecraft from several angles and choose a three-quarter view that reveals defining subsystems without colliding with HUD copy.
- [style] [scope] When the user grants layout freedom and supplies a futuristic HUD reference, do not preserve the old three-column dashboard silhouette; make the 3D scene the workspace and float task-specific instruments above it.
- [assumption] A fixed world-space camera offset can align an inner planet with the Sun and expose its night side; derive focus framing from Sun-relative radial and tangent vectors.

- [style] A major UI makeover cannot stop at colors, border radii, and component primitives; it must be unmistakably different in silhouette, hierarchy, density, and surface composition at first glance.

- [tooling] In this Vinext project, do not run a UI initializer that can overwrite `app/globals.css` or reintroduce a Tailwind package import; integrate shadcn primitives manually and verify the production build.

- [tooling] When a supplied motion reference cannot be decoded, do not claim frame-exact reproduction; implement the explicit visual/interaction contract and identify the visual-comparison limitation.

- [perf] [tooling] Keep R3F shader uniform containers stable with a one-time state initializer; never replace the container on a slider change or read `ref.current` during React render.
- [assumption] [style] Before changing lighting, UVs, or materials for a globe artifact, inspect the source texture itself for blank, clipped, or corrupt regions.

- [tests] [perf] Do not read `performance.now()` while rendering a React component; capture startup timing in an effect so the render stays pure and hydration-safe.
- [style] [assumption] Do not simulate spherical surfaces with fixed 2D pixel blocks or invented high-contrast craters; use mission maps where available and seamless low-contrast sphere-space variation where the surface is unresolved.
- [style] A visible asteroid point can still read as a star when it remains small, circular, and glow-like; close belt samples need larger opaque irregular silhouettes with surface shading.
- [assumption] `THREE.Color` values are linear; before writing them into an sRGB-tagged `DataTexture`, encode them back to sRGB or the renderer will decode twice and make generated surfaces too dark.
- [scope] The three-second object glow must be triggered only by an Object Browser row click; direct scene selection, double-click focus, and the Focus camera button must not start it.
- [tests] When a new requirement intentionally supersedes a UI or rate contract, revise the matching regression assertion alongside the implementation rather than treating the expected failure as a product defect.
- [scope] "Keep reverting" was clarified to mean remove the entire Sun-ray/glare feature, including the earlier yellow single-plane lines; do not stop at the immediately preceding visual revision when the screenshot identifies an older clean target.
- [scope] When the user rejects the latest visual revision and asks to revert, restore the exact immediately preceding published state unless they identify an older target.
- [scope] The prior 1-day/sec playback ceiling is superseded: expose 24-hours/sec, 6-calendar-months/sec, and 1-calendar-year/sec while keeping orientation derived from the absolute simulation date.
- [assumption] Do not place distant stars in a shallow world-space shell that the camera can traverse; at Solar System scale, render catalog directions as an infinity-anchored field.
- [tests] When the scientific catalog sample size changes, update the contract test to verify both the new row count and the rendering invariant it enables.
- [style] Do not scale selected-object callout typography from projected planet diameter; camera pitch and body size must never change HUD readability.

- [perf] High orbital-fast-forward rates make fast planetary spins strobe, stop, or reverse perceptually; interactive day/night playback must stay below the renderer's temporal-alias threshold.
- [tests] Do not assume a demand-rendered Three Fiber frame delta matches wall time; verify the displayed simulation rate live and use a monotonic clock anchor when accuracy matters.
- [assumption] Do not combine a >90° obliquity with a signed retrograde prime-meridian rate without normalizing the displayed pole, or the direction can be inverted twice.

- [style] Centering the label panel alone is insufficient; the connector and terminal marker must point to the same body-center axis.
- [tooling] When packaging this Vinext project for Sites, rerun the normal build after any Netlify-targeted build so `dist/server/index.js` exists.
- [style] Centering a callout wrapper does not guarantee the visible panel is centered; make the panel midpoint explicitly coincide with the planet anchor.
- [style] A fixed-pixel selected callout is still too large at overview distance; scale the complete HUD assembly from projected body size with a readable minimum.
- [perf] Demand-rendered HTML overlays may mount after the initial frame; request one explicit invalidation so imperative camera-dependent styling initializes without enabling a continuous render loop.
- [assumption] Manual input during the focus lerp must cancel only that lerp; never clear `focusedObjectId` or disable subsequent target tracking.
- [tests] Avoid synchronous React state changes inside effects; schedule animation phase changes through controlled callbacks and verify lint before visual QA.
- [scope] The earlier true-relative-radius rule is superseded: the overview must use a disclosed visibility-enhanced radius curve with correct planet size order, while inspectors retain scientific radii.
- [perf] Demand-render the scene when idle; advance the simulation clock inside the 3D frame loop and throttle surrounding React UI synchronization.
- [assumption] Planet axial rotation must derive from simulation date, not elapsed screen time, so pausing the timeline also pauses the planet textures.
- [style] Do not use depth of field or bloom in the main solar-system view; the user requires zero intentional blur and vector-clean edges.
- [perf] DPR 1 is not acceptable on Retina even when stable; use a fixed native-density canvas and recover performance by reducing render passes and shader/geometry cost.
- [tooling] Context-free patch hunks can match the wrong repeated package-lock sections; include unique package context when restoring generated lockfile churn.
- [tooling] Do not assume Nitro uses its generic `.output/public` directory on every host; inspect the selected provider preset's emitted paths before setting a publish directory.
- [perf] Do not combine AdaptiveDpr with a multi-sampled full-screen EffectComposer without large-viewport stress testing; prefer fixed DPR, zero composer MSAA, and SMAA for predictable memory use.
- [assumption] A scientifically sourced map is not automatically a suitable photoreal globe texture; inspect its visual encoding and prefer satellite color imagery when realism is the goal.
- [scope] Never describe a whole-system browser view as “true scale” when diameter and distance use different mappings; disclose proportional planet radii and compressed distance/Sun separately.
- [tooling] After a standalone TypeScript check in an incremental project, remove any newly generated `tsconfig.tsbuildinfo` artifact before handoff.
- [tooling] Do not try to navigate a claimed generated browser-error page; keep the browser binding and create a fresh tab for the active localhost URL.
- [assumption] Empty-space deselection must require a low-movement primary-button click; a raw scene click can fire after an OrbitControls drag and incorrectly hide the inspector.
- [assumption] Camera rotation and zoom must preserve the focus lock; only deselecting the focused object should release it.
- [style] Do not use a continuous ring as a planet-selection marker; it can be mistaken for physical rings on Saturn or make ringless planets appear ringed.

## What Worked / What Didn’t

- A 2× startup-only canvas plus a 2048 px WebP diffuse map removes Retina softness without increasing the persistent Lab renderer's cost; rare transform/opacity signal bursts provide cyberpunk character without a full-screen post-processing pass.

- NASA's 39,245-triangle Parker Solar Probe model remains visually detailed after duplicate removal, WebP texture conversion, and Meshopt geometry compression; a 475 KB local GLB is a better startup asset than either the 6.29 MB source or a primitive approximation.
- A full-canvas scene with floating catalog, timeline, layer, and tabbed telemetry instruments reads as a mission lab rather than a generic dashboard while keeping all existing interactions discoverable.
- Focus-dependent sphere detail and JPL-derived spheroid flattening improve close views without raising overview geometry cost; sun-aware rim shading adds depth without a post-processing pass.
- A small constructed R3F survey probe creates a materially richer readiness screen and is fully removed after entry, leaving only the main scene canvas.

- NASA mission diffuse maps work for Ceres, Pluto, and Vesta; continuous 3D noise on unit-sphere coordinates prevents seams and polar pinwheels for bodies without global imaging.
- Procedural silhouette, directional rock shading, and a crater cue make close asteroid particles read as bodies while retaining one draw call; thousands of individual meshes are unnecessary here.
- Distance-aware shader point size keeps the representative belt visible both in the overview and at close range without increasing draw calls.
- A low emissive-map floor preserves texture detail on nightsides while leaving the Sun-driven terminator and directional shading intact.
- A representative main belt can read densely while remaining cheap: one shader point draw call, deterministic orbital elements, and explicit Kirkwood gaps are enough without thousands of meshes.
- Rewinding JPL SBDB epoch mean longitude to J2000 preserves the existing absolute-date Kepler pipeline while keeping the source solution epoch and mean motion explicit.
- The solar-ray billboard was lightweight but visually rejected; the accepted Sun treatment is the clean granular sphere with no separate ray or glare layer.
- Calendar-month interpolation preserves exact UTC month boundaries, leap-day clamping, and absolute-date planet orientation at every playback rate.
- A NASA SVS Milky Way-only equirectangular background sampled by view direction supplies real galactic structure without world-space enclosure parallax.
- Keeping 16,000 Gaia points in one draw call provides denser catalog detail without reintroducing full-screen post-processing or per-star DOM/mesh overhead.
- Absolute J2000 prime-meridian evaluation makes pause, date jumps, and camera-only renders deterministic; no per-frame angle accumulation is needed.
- A 6-hours/sec default keeps Jupiter under 3.7° per frame at 60 FPS, while a 1-day/sec maximum remains under 15° per frame.
- Live timing checks caught a renderer delta mismatch that source-level tests could not reveal; `performance.now()` restored the requested clock rate.

- A short vertical stem ending in a centered diamond reads more cleanly than an angled leader for a panel already centered above the planet.
- The configured Sites project can privately publish the exact Git-backed Vinext build once its source branch and archive agree on the commit SHA.
- Positioning the panel at `left: 50%` with `translateX(-50%)` creates an explicit, scale-independent center relationship to the selected planet.
- Projected-diameter scaling with a 0.56–1.0 clamp keeps overview labels subordinate while preserving the designed close-focus composition.
- Wiring OrbitControls `onStart` to stop the camera lerp removes snap-back while the existing frame-delta tracking keeps the planet locked during simulation playback.
- A single selected-object HTML callout with a leader line is more legible than nine persistent labels and does not cover the selected planet.
- A monotonic visibility curve plus closer object-focus framing preserves size order without sacrificing small-world inspectability.
- Demand rendering, a 1.5 DPR ceiling, static survey/Sun shaders, and non-DOM labels materially reduce idle and interactive rendering cost without reintroducing blur effects.
- Computing axial phase from J2000 and the signed rotation period keeps play, pause, date jumps, and retrograde rotation in one consistent time model.
- Removing the full-screen composer and using native WebGL antialiasing produces sharper output with far less per-frame work.
- Fixed DPR 1 prevented black frames but was visibly blurry when enlarged on a DPR-2 Retina display.
- A local Gaia DR3 subset provides reproducible 3D sky positions and color/brightness cues without shipping a fake panorama or requiring runtime API calls.
- A restrained postprocessing stack adds depth, but adaptive DPR is not safe alongside this project’s multi-pass composer at large viewport sizes.
- Concentric HTML buttons create an accessible interactive cutaway without adding image assets or a new rendering dependency.
- Existing `npm run dev` workflow starts a working local preview; allow Vite to select another port when 3000 is occupied.
- Translating the camera by the focused target’s frame-to-frame delta preserves the user’s viewing offset while simulation time advances.
- A transparent back-facing scene sphere plus a primary-button movement threshold turns intentional empty-space clicks into deselection without reacting to camera drags.
## User Preferences

- The main Lab UI should use the same readable cyan/magenta cyberpunk mission-system language as the main menu while remaining simple to navigate and adding no interface animation effects. Replace generic browser controls such as the simulation-rate dropdown with purpose-built branded controls.

- Fully remove the probe exhaust. Render subsystem callouts as semi-transparent cyberpunk vector screens with angular cyan rails and brief randomly timed pixel tearing/RGB split, while keeping the text legible.
- Replace whole-menu 3D cursor tilt with a screen-distortion wake: local trailing ripples, subtle chromatic aberration on content beneath the pointer path, and a perfectly stable interface whenever the pointer stops.
- Keep the accepted probe position and photographic detail, but make the menu feel in flight through a realistic exhaust anchored behind the white rear/heat-shield assembly, small synchronized motion, and gentle star travel. Cursor wake may affect callout buttons and controls but never the probe artwork.
- Orbital Lab messaging should describe a broad interactive web-based space simulation and mission lab, not imply the product is only a Parker/JPL probe viewer.
- Preserve every core visual feature while scaling pixel density and data density automatically for constrained hardware; low-end access is more important than rendering the same hidden workload on every device.

- The preload should be a highly animated cyberpunk data environment with the existing cyan border language, persistent magenta corruption, strong typography, and no central motherboard/device figure.
- Parker subsystem callouts must travel smoothly with the probe, and probe motion must never flicker, flip, or distort whether the pointer is moving or stationary.
- After READY, use a short, clean, same-theme mission handoff into the Lab rather than the prior long black-hole flight sequence.

- Show a polished futuristic preloader before the Parker main menu so no late probe appearance is visible; use a dark technical hardware-acquisition sequence with a restrained transition into the already-approved menu.
- Probe parallax, cursor-driven relighting, and cyberpunk signal glitches must be visually independent; cursor movement should deepen the spacecraft without triggering or magnifying flicker.

- Keep cursor response local to the wake path; do not restore whole-cover tilt or nested probe parallax.

- For the current Parker refinement, prioritize high-resolution image detail with Live2D/Spine-like layered parallax, deformation, and subtle independent motion; no other UI changes are allowed.

- The Parker startup must remain a live interface: independently rendered HUD marks and callouts, a sharp 3D probe with thruster motion, mouse-driven depth/parallax, persistent magenta/cyan telemetry, and a real READY control. The fifth image is a layout/detail guide, not a background replacement.

- The preferred startup cover is the supplied Parker-probe composition: large ORBITAL/LAB identity on the left, real spacecraft on the right, four scientific callouts, cyan HUD framing, and intermittent magenta/cyan cyberpunk glitches—implemented on the existing loader rather than as a separate intro gate.

- Do not retain the Vimeo-inspired acid-green acquisition gate, scanline transition, or verification chip; keep the previously approved Parker probe startup.

- The main menu should strongly emphasize a crisp cyberpunk mission-system aesthetic: tight uppercase grotesk typography, angular technical controls, RGB signal corruption, brief glitch/flicker events, and labeled spacecraft subsystem bubbles—while avoiding persistent blur or unreadable motion.

- Loading-screen spacecraft should use detailed, credible NASA/open-source 3D models rather than primitive stand-ins, while remaining optimized and visually composed as part of the mission HUD.
- Prefer a dark, full-canvas futuristic mission-control interface based on the clean NASA-style reference; major redesigns may rearrange the workspace freely and must change silhouette, hierarchy, information flow, typography, spacing, and control presentation—not only colors or component primitives.
- Keep dense educational information separated into task-focused Overview, Climate, and Interior views instead of stacking every section in one long inspector.
- Use shadcn/ui for interface makeovers, but preserve the database, scientific renderer, existing feature behavior, and performance budget.

- The user is interested in extending Codex with reputable third-party skills and wants both a plain-language explanation and installation handled directly.
- Startup must remain on the completed loader until the user explicitly selects BEGIN; cinematic transitions may be major and highly detailed when confined to this pre-entry sequence.

- Startup should feel like a detailed, high-quality sci-fi systems sequence while serving as a real readiness gate; never reveal a partially assembled solar system behind it.
- Small-body surfaces must avoid visibly tiled texture wrapping and should distinguish real mission maps from scientifically constrained illustrations.
- Close asteroid-belt particles should be visibly larger and read as irregular rocky bodies rather than blending with the background stars.
- Fix the primary realistic-lighting view before adding a Blender-style unshaded mode; add a separate shading mode only if the corrected view still cannot keep bodies readable.
- Trigger the three-second dark-to-bright locating glow only from the Object Browser; ordinary 3D scene selection should immediately show only the persistent selection reticle.
- Keep the right inspector column present after de-selection but visually empty until another object is selected.
- Provide a compact translucent top-right scene-layer menu for independent category visibility and three-second locating pulses.
- Use Space as a play/pause shortcut and offer chronological rate choices from hours through calendar years.
- Do not render yellow radial lines or any separate ray/glare billboard around the Sun; keep the original clean solar surface.
- After rejecting a visual revision, prefer a complete rollback to the prior working version over another unsolicited tuning pass.
- Timeline playback should offer 24 hours/sec, 6 months/sec, and one full calendar year/sec; calendar-scale options should respect real month/year boundaries.
- Keep the Explore grid hidden; reserve reference-grid treatment for the future Simulate tab.
- Space must not read as a texture room or nearby spherical shell when rotating or zooming; favor an infinity-anchored NASA/accredited-data sky with live catalog stars.
- Planet rotation must follow the simulation date accurately, preserve retrograde direction, and stop completely whenever playback is paused.

- Keep planet names clearly legible at overview scale by enlarging the title typography independently of the panel footprint.
- Align the bubble, connector line, terminal marker, reticle, and planet on one centered visual axis.
- Center the visible bubble panel horizontally over the selected planet; the leader line may extend to the left but must not shift the bubble itself.
- Keep every selected-object bubble tag at one uniform screen-space panel and font size across planet sizes, camera pitch, and distance; adjust only connector clearance when necessary.
- Show planet name tags only for the selected object, using compact sci-fi HUD styling, a leader line, and subtle reveal/dismiss motion that does not cover the body.
- Allow rotate and zoom input immediately after Focus camera is pressed; user input must interrupt automatic framing without releasing the lock.
- Preserve NASA physical radii in educational data, but enlarge overview planets with the correct size order so Mercury and other small worlds remain noticeable; the Sun may use a reduced display radius.
- Require zero intentional blur in the main scene; favor clean, vector-like edges and steady 60-FPS interaction over cinematic effects.
- Prioritize visual realism based on NASA/accredited public data, while optimizing asset size and effects for a smooth user experience.
- Prefer live geometry, catalog data, and shaders over a decorative image wrapped around the entire space background.
- Prefer a working preview before continuing development.
- Keep new educational features visually uniform with the existing global theme.
- Favor concise teaching copy plus interactive visual explanations.
- Keep motion effects small and informative; avoid major slides or transitions that compete with the simulation.
- Camera deselection and focus behavior should feel smooth and avoid surprise resets.
- Once focused, an object must stay camera-locked through rotation and zoom until the object is deselected.
- Selection markers should look like HUD interface chrome and must not resemble a planet’s physical features.

## Repo-Specific Conventions

- Route every inspector Focus Camera click through `focusObject(objectId)`; never depend on a separately captured selected object when the button already owns the target ID.
- Keep `.timeline-panel` labels inside its semantic content and keep `.inspector::before` decoration-only; empty inspector messaging belongs in `.inspector-empty-state`.
- Use `VisualPerformanceBudget.antialias` with the existing demand Canvas so low-core, low-memory, high-pixel, reduced-motion, or save-data clients receive the constrained GPU path automatically.

- Import `app/lab-cyber-ui.css` after the legacy interface styles so it owns static Lab presentation without altering startup screens or scene code. Keep simulation rates centralized in `SimulationRateControl`; do not restore a native rate `<select>`.

- `CursorWakeEffect` owns startup pointer response: it must remain React-state-free, cap its 2D backing store at 1.25 DPR, keep at most 22 points, and stop requesting frames once the 520 ms trail expires.
- Use `getVisualPerformanceBudget()` for startup/main DPR and catalog density; constrained devices keep every scene feature while using 1.25 scene DPR, 1.2 startup DPR, 9,600 Gaia samples, and 960 one-draw-call belt particles.
- Keep the startup WebGL backdrop on `frameloop="demand"`; `StartupFrameBudget` may invalidate at 12 FPS (8 constrained) only while visible, and must stop in a hidden tab.
- Synchronize `.startup-probe-plate-drift` and `.startup-probe-callout-drift` keyframes/duration; propulsion originates behind the white rear/heat-shield assembly identified in the approved composition and remains behind the single plate. Exclude the plate from `data-wake-reactive`.

- Render the Parker hero with exactly one base `<Image>` plus a masked relight; do not restore clipped duplicate probe plates or probe-local signal slices.
- Do not restore `--probe-rig-*`, `--probe-hover-transform`, or any `--startup-*-transform` pointer variables; the wake targets individual elements and returns them to zero.
- Keep the main-menu preload image-free and canvas-free, and use `MissionEntryTransition` for the lightweight post-READY handoff; the retired black-hole component must remain outside the active bundle.

- Preload `public/images/probe/parker-probe-rig.png` from the document head, explicitly decode the base image, wait for two startup-backdrop frames plus fonts, and keep the CSS-only `MainMenuPreloader` mounted until all three readiness conditions are satisfied.
- Keep startup pointer motion event-driven through `CursorWakeEffect`; do not restore a perpetual UI style-write loop.

- Under reduced motion, hide the cursor-wake canvas, freeze propulsion/corner motion, and preserve the exact static layout.

- Render the Parker subject as the sharp alpha plate at `public/images/probe/parker-probe-rig.png`; require the plate load before readiness, use adaptive capped DPR for the live backdrop, and tear the startup renderer down before the Lab becomes interactive.
- Parker attitude-control effects must be short, restrained side-nozzle puffs; never restore a continuous central rocket plume.
- Derive major-planet polar display scale from the stored JPL equatorial radius and mean radius; keep this shape correction independent from the disclosed visibility-enhanced overview radius.
- Use Sun-relative radial/tangent camera framing for focused orbiting bodies so the selected surface is illuminated and the Sun does not sit on the body centerline.
- Keep the startup survey-probe canvas isolated to the readiness screen and verify it is destroyed before the main workspace is interactive.

- Preload all scene image paths at bundle initialization, keep the full body/background set under one Suspense boundary, and dismiss startup only after Gaia parsing plus three demand-rendered frames.
- Use local 2048×1024 NASA mission derivatives for Ceres, Pluto, and Vesta; keep unresolved small-body surfaces seamless, low-contrast, and explicitly labeled as observation-constrained illustrations.
- Keep belt particles shader-generated with distance-aware size, irregular opaque silhouettes, and restrained rock shading; do not introduce per-rock meshes without a measured performance justification.
- Generated small-body `DataTexture` bytes must be sRGB-encoded before applying `SRGBColorSpace`; retain a regression check for this conversion.
- Store dwarf-planet and representative-asteroid physical/orbital data in `data/small-bodies.ts`; use JPL SBDB epoch elements and label the browser propagation as a lightweight two-body model.
- Render the representative asteroid belt through one `AsteroidBeltField` point draw call; do not replace it with per-rock React/Three meshes.
- Do not add `SunRays`, radial-line billboards, or additive solar-glare planes; the Sun should render through `SunSurface` only.
- Use calendar-aware interpolation for month/year playback rates; planet orientation must still be evaluated from the resulting absolute simulation timestamp.
- Keep the Explore scene free of `gridHelper`; add any future grid within Simulate-specific scene state instead.
- Render Gaia stars as one camera-centered shader point volume and keep the NASA Milky Way map on `scene.background`, never on nearby world-space sphere geometry.
- Store planetary rotation as JPL NAIF prime-meridian coefficients and evaluate absolute orientation from J2000; do not restore `rotation.y += delta` or rounded period accumulation.
- Advance the simulation with the monotonic wall-clock interval in `SimulationFrameDriver`; keep rate controls at or below 1 simulated day per real second unless an explicitly non-rotating orbit-scrub mode is added.

- Keep the selected-object callout stem and diamond at 50% of the planet-anchored wrapper; do not reintroduce an off-axis joint.
- For the configured Sites project, publish the normal Vinext build archive; do not package the Netlify-targeted output.
- Keep `.callout-panel` centered with percentage positioning; adjust anchor, joint, and leader geometry independently of the panel center.
- Keep `SciFiCallout` panel dimensions and typography fixed in screen space; never derive its scale from `bodyExtent` or camera projection.
- Keep `CameraRig` focus tracking separate from its temporary focus transition; OrbitControls may stop the transition but only selection state may release the focus target.
- Render world-space object-name callouts through `SciFiCallout` only when that object is selected and labels are enabled.
- Route planet overview radii through `planetRenderRadius` in `lib/visual-scales.ts`; keep NASA radii in `data/planets.ts` and disclose the nonphysical overview scale.
- Keep the main Canvas on demand rendering with a 1.5 DPR ceiling unless measured evidence supports a higher budget.
- Keep the main Canvas free of depth of field, bloom, and full-screen post-processing unless a later explicit request overrides the sharpness/60-FPS requirement.
- Keep physical radius data in `data/planets.ts` and visual mapping in `lib/visual-scales.ts`; never restore per-planet hand-tuned display radii.
- Record scientific asset provenance and scale disclosures in `public/SCIENTIFIC_ASSETS.md`.
- Use the existing vinext npm scripts for development and builds.
- Use `npm run build:netlify` plus the Netlify Nitro adapter for Netlify production builds; Netlify publishes `dist` and receives generated functions from `.netlify/functions-internal`.
- Keep planet educational content in `data/planet-education.ts`, separate from JPL orbital elements.
- Use `CelestialObjectId` for shared planet/Sun selection and focus state; keep stellar education in `data/sun.ts`.
## Open Questions / Next Time

- High-speed calendar playback is intentionally enabled for orbital exploration; if spin aliasing becomes objectionable, add a separate orbit-focused visualization mode without changing the underlying absolute orientation math.
