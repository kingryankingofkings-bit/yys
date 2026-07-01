import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import "./styles.css";

const app = document.querySelector("#app");

if (!app) {
  throw new Error("Prototype Forge mount element #app is missing.");
}

app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">3D</div>
        <div class="brand-title">
          <strong>Prototype Forge</strong>
          <span>Parametric parts, measurements, checks, export</span>
        </div>
      </div>

      <nav class="toolbar" aria-label="Model tools">
        <div class="toolbar-group" role="group" aria-label="Transform mode">
          <button class="mode-btn" data-mode="translate" aria-pressed="true" title="Move selected part">Move</button>
          <button class="mode-btn" data-mode="rotate" aria-pressed="false" title="Rotate selected part">Turn</button>
          <button class="mode-btn" data-mode="scale" aria-pressed="false" title="Scale selected part">Size</button>
        </div>
        <div class="toolbar-group" role="group" aria-label="Scene actions">
          <button class="icon-btn" data-action="undo" title="Undo">U</button>
          <button class="icon-btn" data-action="redo" title="Redo">R</button>
          <button class="icon-btn" data-action="duplicate" title="Duplicate selected part">D</button>
          <button class="icon-btn" data-action="delete" title="Delete selected part">Del</button>
          <button class="icon-btn" data-action="focus" title="Focus selected part">Fit</button>
        </div>
        <div class="toolbar-group" role="group" aria-label="View toggles">
          <button class="icon-btn" data-action="toggle-grid" aria-pressed="true" title="Toggle grid">Grid</button>
          <button class="icon-btn" data-action="toggle-ghost" aria-pressed="true" title="Toggle clearance envelope">Ghost</button>
          <button class="icon-btn" data-action="toggle-snap" aria-pressed="true" title="Toggle 5 millimeter snap">Snap</button>
          <button class="icon-btn" data-action="project-coach" title="Start project creation coach">Coach</button>
          <button class="icon-btn" data-action="tutorial" title="Open full walkthrough">Guide</button>
        </div>
      </nav>

      <div class="project-actions">
        <button class="mini-btn" data-action="project-coach" title="Start project creation coach">Coach</button>
        <button class="mini-btn" data-action="tutorial" title="Open full walkthrough">Guide</button>
        <button class="mini-btn" data-action="new" title="Start a blank prototype">New</button>
        <button class="mini-btn" data-action="import" title="Import prototype JSON">Import</button>
        <button class="mini-btn" data-action="export-json" title="Export prototype JSON">JSON</button>
        <button class="primary-btn" data-action="export-stl" title="Export STL mesh">Export STL</button>
      </div>
    </header>

    <section class="workspace">
      <aside class="tool-rail" aria-label="Part library">
        <button class="tool-btn" data-add="box" title="Add box"><span class="tool-icon">Box</span><span class="tool-label">Block</span></button>
        <button class="tool-btn" data-add="cylinder" title="Add cylinder"><span class="tool-icon">Cyl</span><span class="tool-label">Tube</span></button>
        <button class="tool-btn" data-add="sphere" title="Add sphere"><span class="tool-icon">Orb</span><span class="tool-label">Ball</span></button>
        <button class="tool-btn" data-add="cone" title="Add cone"><span class="tool-icon">Tip</span><span class="tool-label">Cone</span></button>
        <button class="tool-btn" data-add="plate" title="Add mounting plate"><span class="tool-icon">Plt</span><span class="tool-label">Plate</span></button>
        <button class="tool-btn" data-add="wheel" title="Add wheel"><span class="tool-icon">Whl</span><span class="tool-label">Wheel</span></button>
        <button class="tool-btn" data-add="axle" title="Add axle"><span class="tool-icon">Ax</span><span class="tool-label">Axle</span></button>
        <button class="tool-btn" data-add="screen" title="Add screen module"><span class="tool-icon">LCD</span><span class="tool-label">Screen</span></button>
      </aside>

      <section class="canvas-wrap" aria-label="3D prototype viewport">
        <canvas id="viewport" tabindex="0" aria-label="3D prototype viewport"></canvas>
        <div class="floating-panel scene-card" aria-label="Prototype metrics">
          <div class="metric"><span>Parts</span><strong id="metric-parts">0</strong></div>
          <div class="metric"><span>Volume</span><strong id="metric-volume">0 cm3</strong></div>
          <div class="metric"><span>Bounds</span><strong id="metric-bounds">0 x 0 x 0</strong></div>
          <div class="metric"><span>Mass est.</span><strong id="metric-mass">0 g</strong></div>
        </div>
        <div class="floating-panel timeline" aria-label="Exploded view control">
          <label for="explode">Explode</label>
          <input id="explode" type="range" min="0" max="160" value="0" />
          <span id="explode-value">0 mm</span>
        </div>
      </section>

      <aside class="inspector" aria-label="Part inspector">
        <section class="panel-section">
          <div class="selection-title">
            <div class="selection-name">
              <strong id="selected-name">No part selected</strong>
              <span id="selected-kind">Select a mesh in the viewport</span>
            </div>
            <button class="mini-btn" data-action="center" title="Move selected part to origin">Center</button>
          </div>
        </section>

        <section class="panel-section">
          <div class="tabs" role="tablist" aria-label="Inspector tabs">
            <button class="tab-btn" id="tab-shape" role="tab" data-tab="shape" aria-selected="true" aria-controls="panel-shape">Shape</button>
            <button class="tab-btn" id="tab-scene" role="tab" data-tab="scene" aria-selected="false" aria-controls="panel-scene">Scene</button>
            <button class="tab-btn" id="tab-checks" role="tab" data-tab="checks" aria-selected="false" aria-controls="panel-checks">Checks</button>
          </div>
        </section>

        <section class="panel-section tab-panel" id="panel-shape" role="tabpanel" data-panel="shape" aria-labelledby="tab-shape">
          <h2>Selected Part</h2>
          <input class="name-input" id="part-name" placeholder="Part name" />
          <h3>Dimensions</h3>
          <div class="field-grid" data-field-group="scale">
            <div class="field"><label for="scale-x">X</label><input id="scale-x" data-vector="scale" data-axis="x" type="number" step="1" /></div>
            <div class="field"><label for="scale-y">Y</label><input id="scale-y" data-vector="scale" data-axis="y" type="number" step="1" /></div>
            <div class="field"><label for="scale-z">Z</label><input id="scale-z" data-vector="scale" data-axis="z" type="number" step="1" /></div>
          </div>
          <div class="section-heading-row">
            <h3>Reshape</h3>
            <button class="mini-btn" data-action="reset-reshape" title="Reset selected part deformation">Reset</button>
          </div>
          <div class="field-grid reshape-grid" data-field-group="reshape">
            <div class="field"><label for="reshape-taper-x">Top X%</label><input id="reshape-taper-x" data-reshape="taperX" type="number" min="-80" max="160" step="1" /></div>
            <div class="field"><label for="reshape-taper-z">Top Z%</label><input id="reshape-taper-z" data-reshape="taperZ" type="number" min="-80" max="160" step="1" /></div>
            <div class="field"><label for="reshape-bottom-x">Bottom X%</label><input id="reshape-bottom-x" data-reshape="bottomTaperX" type="number" min="-80" max="160" step="1" /></div>
            <div class="field"><label for="reshape-bottom-z">Bottom Z%</label><input id="reshape-bottom-z" data-reshape="bottomTaperZ" type="number" min="-80" max="160" step="1" /></div>
            <div class="field"><label for="reshape-shear-x">Shear X%</label><input id="reshape-shear-x" data-reshape="shearX" type="number" min="-100" max="100" step="1" /></div>
            <div class="field"><label for="reshape-shear-z">Shear Z%</label><input id="reshape-shear-z" data-reshape="shearZ" type="number" min="-100" max="100" step="1" /></div>
            <div class="field"><label for="reshape-bend-x">Bend X%</label><input id="reshape-bend-x" data-reshape="bendX" type="number" min="-120" max="120" step="1" /></div>
            <div class="field"><label for="reshape-bend-z">Bend Z%</label><input id="reshape-bend-z" data-reshape="bendZ" type="number" min="-120" max="120" step="1" /></div>
            <div class="field"><label for="reshape-bulge">Bulge%</label><input id="reshape-bulge" data-reshape="bulge" type="number" min="-80" max="160" step="1" /></div>
            <div class="field"><label for="reshape-twist">Twist</label><input id="reshape-twist" data-reshape="twist" type="number" min="-240" max="240" step="1" /></div>
          </div>
          <h3>Position</h3>
          <div class="field-grid" data-field-group="position">
            <div class="field"><label for="pos-x">X</label><input id="pos-x" data-vector="position" data-axis="x" type="number" step="1" /></div>
            <div class="field"><label for="pos-y">Y</label><input id="pos-y" data-vector="position" data-axis="y" type="number" step="1" /></div>
            <div class="field"><label for="pos-z">Z</label><input id="pos-z" data-vector="position" data-axis="z" type="number" step="1" /></div>
          </div>
          <h3>Material</h3>
          <div class="field-grid">
            <div class="field"><label for="part-color">Color</label><input id="part-color" type="color" /></div>
            <div class="field"><label for="material">Type</label><select id="material"><option>plastic</option><option>metal</option><option>rubber</option><option>glass</option></select></div>
            <div class="field"><label for="opacity">Alpha</label><input id="opacity" type="number" min="0.15" max="1" step="0.05" /></div>
          </div>
        </section>

        <section class="panel-section tab-panel" id="panel-scene" role="tabpanel" data-panel="scene" aria-labelledby="tab-scene" hidden>
          <h2>Workspace</h2>
          <div class="control-row">
            <label for="units">Units</label>
            <select id="units">
              <option value="mm">Millimeters</option>
              <option value="in">Inches</option>
            </select>
          </div>
          <div class="control-row">
            <label for="preset">Starter preset</label>
            <select id="preset">
              <option value="">Choose</option>
              <option value="device">Handheld device</option>
              <option value="stand">Adjustable stand</option>
              <option value="cart">Rolling cart</option>
            </select>
          </div>
          <label class="check-row" for="mirror-x"><span>Mirror new parts on X</span><input id="mirror-x" type="checkbox" /></label>
          <label class="check-row" for="show-labels"><span>Show part labels</span><input id="show-labels" type="checkbox" checked /></label>
          <label class="check-row" for="ortho"><span>Orthographic camera</span><input id="ortho" type="checkbox" /></label>
        </section>

        <section class="panel-section tab-panel" id="panel-checks" role="tabpanel" data-panel="checks" aria-labelledby="tab-checks" hidden>
          <h2>Prototype Checks</h2>
          <div class="warning-list" id="warnings"></div>
        </section>

        <section class="panel-section">
          <h2>Parts</h2>
          <div class="parts-list" id="parts-list"></div>
        </section>
      </aside>
    </section>

    <footer class="statusbar">
      <span id="status">Ready. Add parts from the rail or import a prototype file.</span>
      <span><span class="kbd">G</span> grid <span class="kbd">S</span> snap <span class="kbd">Del</span> delete</span>
    </footer>
    <input class="hidden-file" id="file-input" type="file" accept="application/json,.json" />
    <div class="function-help" id="function-help" role="tooltip" aria-hidden="true"></div>

    <section class="tutorial-veil" id="tutorial" aria-hidden="true">
      <div class="tutorial-dialog" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
        <header class="tutorial-header">
          <div>
            <span class="tutorial-eyebrow">Complete walkthrough</span>
            <h2 id="tutorial-title">Learn every Prototype Forge function</h2>
          </div>
          <button class="mini-btn" data-tutorial-close title="Close walkthrough">Close</button>
        </header>
        <div class="tutorial-layout">
          <nav class="tutorial-nav" id="tutorial-nav" aria-label="Walkthrough topics"></nav>
          <article class="tutorial-content">
            <div class="tutorial-progress">
              <span id="tutorial-step-count">Step 1 of 1</span>
              <progress id="tutorial-progress" max="1" value="1"></progress>
            </div>
            <h3 id="tutorial-step-title"></h3>
            <p id="tutorial-step-summary"></p>
            <div class="tutorial-list" id="tutorial-step-points"></div>
            <div class="tutorial-try" id="tutorial-step-try"></div>
            <footer class="tutorial-footer">
              <button class="mini-btn" data-tutorial-prev>Previous</button>
              <button class="mini-btn" data-tutorial-try>Try this</button>
              <button class="primary-btn" data-tutorial-next>Next</button>
            </footer>
          </article>
        </div>
      </div>
    </section>
  </main>
`;

const canvas = document.querySelector("#viewport");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x15171a);
scene.fog = new THREE.Fog(0x15171a, 650, 2200);

const perspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 5000);
perspectiveCamera.position.set(260, 210, 340);
const orthoCamera = new THREE.OrthographicCamera(-260, 260, 180, -180, 0.1, 5000);
orthoCamera.position.copy(perspectiveCamera.position);
let camera = perspectiveCamera;

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.target.set(0, 30, 0);

const transform = new TransformControls(camera, renderer.domElement);
transform.setMode("translate");
transform.setTranslationSnap(5);
transform.setRotationSnap(THREE.MathUtils.degToRad(15));
scene.add(transform);

const partsGroup = new THREE.Group();
partsGroup.name = "Prototype Parts";
scene.add(partsGroup);

const labelsGroup = new THREE.Group();
scene.add(labelsGroup);

const grid = new THREE.GridHelper(600, 60, 0x5e6a7d, 0x303741);
grid.material.opacity = 0.5;
grid.material.transparent = true;
scene.add(grid);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1200, 1200),
  new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.26 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.5;
ground.receiveShadow = true;
scene.add(ground);

const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
keyLight.position.set(220, 360, 170);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -400;
keyLight.shadow.camera.right = 400;
keyLight.shadow.camera.top = 400;
keyLight.shadow.camera.bottom = -400;
scene.add(keyLight);
scene.add(new THREE.HemisphereLight(0xa9c9ff, 0x394047, 1.6));

const ghostMaterial = new THREE.MeshBasicMaterial({
  color: 0x8ee6c8,
  transparent: true,
  opacity: 0.08,
  depthWrite: false,
  side: THREE.BackSide,
});
const ghostBox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), ghostMaterial);
ghostBox.visible = true;
scene.add(ghostBox);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const boxHelper = new THREE.Box3Helper(new THREE.Box3(), 0x8ee6c8);
boxHelper.visible = false;
scene.add(boxHelper);

const state = {
  selectedId: null,
  unit: "mm",
  snap: true,
  showLabels: true,
  mirrorX: false,
  ghost: true,
  history: [],
  future: [],
  isApplyingHistory: false,
  explode: 0,
  tutorialIndex: 0,
  tutorialMode: "guide",
  tutorialReturnFocus: null,
  activeHelpControl: null,
};

const materialPresets = {
  plastic: { roughness: 0.58, metalness: 0.02, opacity: 1 },
  metal: { roughness: 0.28, metalness: 0.75, opacity: 1 },
  rubber: { roughness: 0.82, metalness: 0, opacity: 1 },
  glass: { roughness: 0.08, metalness: 0, opacity: 0.38 },
};

const partDefaults = {
  box: { name: "Block", color: "#67a6ff", scale: [70, 35, 48], position: [0, 18, 0], material: "plastic" },
  cylinder: { name: "Tube", color: "#f0d37a", scale: [42, 70, 42], position: [0, 35, 0], material: "metal" },
  sphere: { name: "Ball Joint", color: "#8ee6c8", scale: [42, 42, 42], position: [0, 42, 0], material: "plastic" },
  cone: { name: "Taper", color: "#cfa7ff", scale: [46, 72, 46], position: [0, 36, 0], material: "plastic" },
  plate: { name: "Mounting Plate", color: "#94a3b8", scale: [150, 8, 90], position: [0, 4, 0], material: "metal" },
  wheel: { name: "Wheel", color: "#2ec79a", scale: [24, 62, 62], position: [0, 62, 0], material: "rubber", rotation: [0, 0, Math.PI / 2] },
  axle: { name: "Axle", color: "#dbeafe", scale: [18, 150, 18], position: [0, 80, 0], material: "metal", rotation: [0, 0, Math.PI / 2] },
  screen: { name: "Screen Module", color: "#1f2937", scale: [90, 8, 56], position: [0, 75, 0], material: "glass", rotation: [THREE.MathUtils.degToRad(68), 0, 0] },
};

const functionHelp = {
  actions: {
    undo: "Undo the last saved modeling change.",
    redo: "Redo the most recently undone modeling change.",
    duplicate: "Copy the selected part and offset the copy so it is easy to grab.",
    delete: "Remove the currently selected part from the prototype.",
    focus: "Move the camera to frame the selected part, or the full assembly when no part is selected.",
    "reset-reshape": "Return the selected part's taper, shear, bend, bulge, and twist controls to zero.",
    "toggle-grid": "Show or hide the floor grid used for visual scale and alignment.",
    "toggle-ghost": "Show or hide the translucent clearance envelope around the full assembly.",
    "toggle-snap": "Toggle 5 mm movement snap and 15 degree rotation snap for cleaner edits.",
    "project-coach": "Open the step-by-step project coach overlay on top of the active workspace.",
    tutorial: "Open the complete reference guide for every tool and workflow.",
    center: "Move the selected part to the project origin while keeping it above the ground plane.",
    new: "Start a blank prototype and replace the current scene.",
    import: "Choose a Prototype Forge JSON file from disk and load it into the scene.",
    "export-json": "Download the editable Prototype Forge JSON project file.",
    "export-stl": "Download an assembled STL mesh for slicers, CAD import, or review tools.",
  },
  adds: {
    box: "Add a rectangular block for housings, brackets, bodies, and solid masses.",
    cylinder: "Add a cylinder for tubes, posts, ports, knobs, and rounded components.",
    sphere: "Add a sphere for ball joints, knobs, rounded details, or spatial markers.",
    cone: "Add a cone for tapered tips, funnels, nozzles, and transitions.",
    plate: "Add a thin mounting plate or base surface.",
    wheel: "Add a wheel-shaped cylinder with rubber material defaults.",
    axle: "Add a long cylindrical axle with metal material defaults.",
    screen: "Add a tilted screen module with glass-like material defaults.",
  },
  modes: {
    translate: "Set the transform gizmo to Move mode.",
    rotate: "Set the transform gizmo to Turn mode.",
    scale: "Set the transform gizmo to Size mode.",
  },
  tabs: {
    shape: "Show precise controls for the selected part's name, dimensions, position, color, material, and opacity.",
    scene: "Show project-wide controls such as units, presets, mirroring, labels, and camera mode.",
    checks: "Show prototype warnings for thin parts, ground-plane intersections, and material issues.",
  },
  ids: {
    explode: "Temporarily spread parts apart for assembly inspection without changing saved positions.",
    "part-name": "Rename the selected part for labels, exports, and the parts list.",
    "scale-x": "Set the selected part's X dimension in the current unit.",
    "scale-y": "Set the selected part's Y dimension in the current unit.",
    "scale-z": "Set the selected part's Z dimension in the current unit.",
    "reshape-taper-x": "Change the top width along X as a precise percentage.",
    "reshape-taper-z": "Change the top depth along Z as a precise percentage.",
    "reshape-bottom-x": "Change the bottom width along X as a precise percentage.",
    "reshape-bottom-z": "Change the bottom depth along Z as a precise percentage.",
    "reshape-shear-x": "Offset the top of the mesh along X by a precise percentage of the part height.",
    "reshape-shear-z": "Offset the top of the mesh along Z by a precise percentage of the part height.",
    "reshape-bend-x": "Bow the middle of the mesh along X while keeping top and bottom more stable.",
    "reshape-bend-z": "Bow the middle of the mesh along Z while keeping top and bottom more stable.",
    "reshape-bulge": "Expand or pinch the middle of the mesh for barrel or hourglass forms.",
    "reshape-twist": "Twist the top of the selected mesh around its vertical axis in degrees.",
    "pos-x": "Move the selected part along the X axis.",
    "pos-y": "Move the selected part along the Y axis.",
    "pos-z": "Move the selected part along the Z axis.",
    "part-color": "Change the selected part's material color.",
    material: "Choose the selected part's material preset.",
    opacity: "Set the selected part's transparency from solid to see-through.",
    units: "Switch inspector measurements between millimeters and inches.",
    preset: "Replace the current model with a starter prototype preset.",
    "mirror-x": "Automatically create a mirrored copy when adding new parts.",
    "show-labels": "Show or hide floating labels above parts in the viewport.",
    ortho: "Toggle orthographic camera mode for flatter technical inspection.",
    viewport: "Click a mesh to select it, drag empty space to orbit, scroll to zoom, and right-drag to pan.",
  },
  tutorial: {
    close: "Close the Guide or Coach panel.",
    prev: "Move to the previous Guide or Coach step.",
    try: "Run the action for the current step.",
    next: "Move to the next step, or finish on the final step.",
  },
};

const tutorialSteps = [
  {
    title: "Workspace and camera",
    target: ".canvas-wrap",
    summary: "The center viewport is the model space. It starts with a preset prototype and stays live while you edit.",
    points: [
      "Drag in empty space to orbit around the prototype.",
      "Scroll to zoom toward or away from the model.",
      "Right-drag or trackpad pan to slide the camera target.",
      "Click any mesh to select it and attach the transform gizmo.",
      "The floating metrics card tracks part count, volume estimate, bounding size, and mass estimate.",
    ],
    tryText: "Focus the camera on the full assembly.",
    run: () => fitView(null),
  },
  {
    title: "Part library",
    target: ".tool-rail",
    summary: "The left rail is the additive modeling library for quickly blocking out physical prototypes.",
    points: [
      "Block adds a rectangular primitive for housings, brackets, and solid masses.",
      "Tube adds a cylinder for posts, ports, barrels, and rounded bodies.",
      "Ball adds a sphere for joints, rounded knobs, and spatial markers.",
      "Cone adds a taper for funnels, tips, and angled transitions.",
      "Plate adds a thin mounting surface.",
      "Wheel, Axle, and Screen insert common prototype modules with useful starting proportions.",
    ],
    tryText: "Add a mounting plate and select it.",
    run: () => addPart("plate"),
  },
  {
    title: "Move, turn, and size",
    target: ".toolbar",
    summary: "The top transform controls switch how the selected part responds to the viewport gizmo.",
    points: [
      "Move translates the selected part on the X, Y, and Z axes.",
      "Turn rotates the selected part around its local axes.",
      "Size scales the selected part with the transform handles.",
      "Snap constrains movement to 5 mm steps and rotation to 15 degree increments.",
      "Grid gives a floor reference so prototype dimensions are easier to judge.",
      "Ghost shows a translucent clearance envelope around the full assembly.",
    ],
    tryText: "Switch to Size mode and keep snap enabled.",
    run: () => {
      document.querySelector('[data-mode="scale"]').click();
      if (!state.snap) document.querySelector('[data-action="toggle-snap"]').click();
    },
  },
  {
    title: "Edit the selected part",
    target: '[data-panel="shape"]',
    tab: "shape",
    summary: "The Shape tab is the precise numeric editor for the selected mesh.",
    points: [
      "Part name changes the label shown above the mesh and in the parts list.",
      "Dimensions X, Y, and Z set the actual size of the selected part in the current unit.",
      "Reshape controls deform the mesh itself with exact top/bottom taper, shear, bend, bulge, and twist values.",
      "Position X, Y, and Z move the selected part numerically.",
      "Color changes the material swatch and viewport color.",
      "Type switches between plastic, metal, rubber, and glass material presets.",
      "Alpha controls transparency; lower values make ghosted or glass-like components.",
    ],
    tryText: "Select the first part and make the Shape tab active.",
    run: () => {
      selectPart(partsGroup.children[0] ?? null);
      activateTab("shape");
    },
  },
  {
    title: "Scene setup",
    target: '[data-panel="scene"]',
    tab: "scene",
    summary: "The Scene tab controls project-wide modeling behavior.",
    points: [
      "Units switches inspector measurements between millimeters and inches.",
      "Starter preset replaces the current assembly with a handheld device, adjustable stand, or rolling cart.",
      "Mirror new parts on X creates a mirrored copy whenever you add a new primitive.",
      "Show part labels toggles floating labels above all parts.",
      "Orthographic camera removes perspective distortion for technical inspection.",
    ],
    tryText: "Open the Scene tab and toggle orthographic view.",
    run: () => {
      activateTab("scene");
      document.querySelector("#ortho").click();
    },
  },
  {
    title: "Assembly actions",
    target: ".toolbar",
    summary: "The action buttons help you revise an assembly quickly without rebuilding it by hand.",
    points: [
      "Undo reverses the last saved model change.",
      "Redo reapplies an undone change.",
      "Duplicate copies the selected part and offsets it slightly.",
      "Delete removes the selected part; the Delete or Backspace key does the same.",
      "Fit moves the camera so the selected part fills the viewport.",
      "Center moves the selected part back to the origin while keeping it on the ground plane.",
    ],
    tryText: "Duplicate the current selected part.",
    run: () => duplicateSelected(),
  },
  {
    title: "Exploded view and metrics",
    target: ".timeline",
    summary: "The bottom slider separates components radially so you can inspect an assembly without permanently moving parts.",
    points: [
      "Explode spreads parts away from their saved base positions.",
      "Dragging the slider back to zero restores the assembled view.",
      "Parts, volume, bounds, and mass update live as geometry changes.",
      "The estimates are for early prototype planning, not manufacturing certification.",
    ],
    tryText: "Move the explode slider to 80 mm.",
    run: () => {
      const slider = document.querySelector("#explode");
      slider.value = 80;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
    },
  },
  {
    title: "Prototype checks",
    target: '[data-panel="checks"]',
    tab: "checks",
    summary: "The Checks tab points out simple geometry issues before you export or continue detailing.",
    points: [
      "Thin-part warnings appear when any dimension is under 3 mm.",
      "Ground-plane warnings appear when a part sinks below the workspace floor.",
      "Glass opacity warnings catch glass materials that are nearly opaque.",
      "When no issues are detected, the panel reports that the obvious checks passed.",
    ],
    tryText: "Open the Checks tab.",
    run: () => activateTab("checks"),
  },
  {
    title: "Parts list and selection",
    target: ".parts-list",
    summary: "The Parts list is a compact assembly tree for selecting and reviewing every mesh in the model.",
    points: [
      "Each row shows the part color, part name, and primitive kind.",
      "Click a row to select that part in the viewport.",
      "The selected row is highlighted and the inspector updates immediately.",
      "Imported part names are rendered safely as text, not executable markup.",
    ],
    tryText: "Select the last part in the model.",
    run: () => selectPart(partsGroup.children.at(-1) ?? null),
  },
  {
    title: "Project files and export",
    target: ".project-actions",
    summary: "The top-right project buttons move your prototype in and out of the app.",
    points: [
      "New clears the assembly while keeping the current unit setting.",
      "Import loads a Prototype Forge JSON file from disk.",
      "JSON exports a complete editable project file with part metadata.",
      "Export STL outputs a mesh file for downstream CAD, slicer, or review workflows.",
      "Autosave stores the latest model in this browser so the prototype restores on reload.",
    ],
    tryText: "Highlight the project buttons without exporting a file.",
    run: () => setStatus("Project buttons: New clears, Import loads JSON, JSON exports editable data, Export STL downloads mesh data."),
  },
  {
    title: "Keyboard shortcuts",
    target: ".statusbar",
    summary: "Shortcuts keep common actions close while you are shaping the model.",
    points: [
      "G toggles the grid.",
      "S toggles snap.",
      "Delete or Backspace removes the selected part.",
      "Ctrl+Z runs Undo.",
      "Ctrl+Y runs Redo.",
      "Input fields ignore these shortcuts so typed values are not interrupted.",
    ],
    tryText: "Toggle the grid once.",
    run: () => document.querySelector('[data-action="toggle-grid"]').click(),
  },
  {
    title: "Recommended prototype workflow",
    target: ".workspace",
    summary: "Use the platform as a fast concepting loop before moving to detailed CAD.",
    points: [
      "Start from a preset or add a base plate.",
      "Block out the major volumes with primitives.",
      "Use numeric dimensions for anything that must fit a real component.",
      "Run Checks, inspect with Explode, then export JSON for future edits.",
      "Export STL when you are ready to hand the mesh to another tool.",
    ],
    tryText: "Return to Move mode and focus the full model.",
    run: () => {
      document.querySelector('[data-mode="translate"]').click();
      fitView(null);
    },
  },
];

const projectWorkflowSteps = [
  {
    title: "1. Start a new project",
    target: ".project-actions",
    summary: "Begin from a clean scene so the prototype you save contains only the parts you intentionally create.",
    points: [
      "Use New when you want a fresh project.",
      "The current unit setting is preserved.",
      "Autosave will begin tracking this new project as you make changes.",
    ],
    tryText: "Clear the current assembly and start fresh.",
    actionLabel: "Start blank",
    run: () => {
      loadScene({ unit: state.unit, parts: [] });
      setStatus("New guided project started.");
    },
  },
  {
    title: "2. Set the workspace rules",
    target: '[data-panel="scene"]',
    tab: "scene",
    summary: "Lock in the basic project behavior before adding geometry.",
    points: [
      "Use millimeters for 3D-printing and small physical products.",
      "Keep Snap on while blocking out parts so dimensions land on clean increments.",
      "Keep labels visible while learning the assembly.",
      "Use orthographic view when you want a flatter technical inspection.",
    ],
    tryText: "Switch to millimeters, enable snap, and show labels.",
    actionLabel: "Apply setup",
    run: () => {
      activateTab("scene");
      state.unit = "mm";
      document.querySelector("#units").value = "mm";
      if (!state.snap) document.querySelector('[data-action="toggle-snap"]').click();
      state.showLabels = true;
      document.querySelector("#show-labels").checked = true;
      syncLabels();
      updateAll();
      setStatus("Workspace set to millimeters with snap and labels enabled.");
    },
  },
  {
    title: "3. Add the base",
    target: ".tool-rail",
    summary: "Most prototypes need a reference body or base plate before detail parts make sense.",
    points: [
      "A base plate establishes footprint and orientation.",
      "Thin plates are useful for mounts, product backs, carts, and stands.",
      "The base becomes the visual anchor for later parts.",
    ],
    tryText: "Create a named base plate.",
    actionLabel: "Add base",
    run: () => {
      const base = addPart("plate", {
        name: "Prototype Base",
        scale: [160, 8, 96],
        position: [0, 4, 0],
        color: "#64748b",
        material: "metal",
      });
      selectPart(base);
      fitView(null);
    },
  },
  {
    title: "4. Add the main body",
    target: ".tool-rail",
    summary: "Block out the largest volume first; fine details are easier once the main mass is in place.",
    points: [
      "Use Block for housings, enclosures, brackets, and solid product forms.",
      "Place it above the base so the checks panel does not report a floor intersection.",
      "Name the part clearly so it remains understandable in the parts list.",
    ],
    tryText: "Add a main housing block.",
    actionLabel: "Add body",
    run: () => {
      const body = addPart("box", {
        name: "Main Housing",
        scale: [96, 38, 58],
        position: [0, 31, 0],
        color: "#67a6ff",
        material: "plastic",
      });
      selectPart(body);
      activateTab("shape");
    },
  },
  {
    title: "5. Size and position precisely",
    target: '[data-panel="shape"]',
    tab: "shape",
    summary: "Use the inspector when the prototype needs dimensions and reshaping instead of eyeballed placement.",
    points: [
      "Dimensions control the selected part size.",
      "Reshape controls alter the actual mesh form with top and bottom taper, shear, bend, bulge, and twist.",
      "Position controls where the part sits in the assembly.",
      "The selected part remains connected to the transform gizmo for visual edits.",
      "Clean numeric values make later export and review less messy.",
    ],
    tryText: "Apply clean dimensions plus taper, bend, and subtle bulge to the main housing.",
    actionLabel: "Shape body",
    run: () => {
      const body = partsGroup.children.find((part) => part.userData.name === "Main Housing") ?? selected();
      if (!body) return;
      selectPart(body);
      body.scale.set(100, 40, 60);
      body.position.set(0, 32, 0);
      body.userData.reshape = normalizeReshape({
        taperX: -12,
        taperZ: -8,
        bottomTaperX: 6,
        bottomTaperZ: 4,
        shearX: 0,
        shearZ: 0,
        bendX: 6,
        bendZ: 0,
        bulge: 5,
        twist: 0,
      });
      rebuildPartGeometry(body);
      body.userData.basePosition.copy(body.position);
      commitHistory();
      updateAll();
      activateTab("shape");
      setStatus("Main Housing sized to 100 x 40 x 60 mm with taper, bend, and subtle bulge.");
    },
  },
  {
    title: "6. Add interface details",
    target: ".tool-rail",
    summary: "Add secondary parts that communicate how the prototype will be used.",
    points: [
      "Screen modules can represent displays, panels, lids, or interface plates.",
      "Cylinders work well for ports, knobs, buttons, and sensors.",
      "Use separate parts for features you may resize or recolor later.",
    ],
    tryText: "Add a screen and a side control.",
    actionLabel: "Add details",
    run: () => {
      addPart("screen", {
        name: "Front Display",
        scale: [72, 6, 42],
        position: [0, 57, -31],
        color: "#111827",
        material: "glass",
        opacity: 0.48,
        rotation: [THREE.MathUtils.degToRad(74), 0, 0],
        skipMirror: true,
      });
      const control = addPart("cylinder", {
        name: "Side Control",
        scale: [14, 22, 14],
        position: [58, 34, 0],
        color: "#f0d37a",
        material: "metal",
        rotation: [0, 0, Math.PI / 2],
        skipMirror: true,
      });
      selectPart(control);
      fitView(null);
    },
  },
  {
    title: "7. Use symmetry when it helps",
    target: '[data-panel="scene"]',
    tab: "scene",
    summary: "Mirror mode speeds up designs that need matching parts on both sides.",
    points: [
      "Turn on Mirror new parts on X before adding symmetrical pieces.",
      "The next primitive receives a mirrored copy automatically.",
      "Turn mirror off again when you return to one-off details.",
    ],
    tryText: "Create mirrored grip pads.",
    actionLabel: "Add mirrored pads",
    run: () => {
      activateTab("scene");
      state.mirrorX = true;
      document.querySelector("#mirror-x").checked = true;
      const grip = addPart("box", {
        name: "Grip Pad",
        scale: [10, 30, 44],
        position: [62, 32, 0],
        color: "#2ec79a",
        material: "rubber",
      });
      state.mirrorX = false;
      document.querySelector("#mirror-x").checked = false;
      selectPart(grip);
      setStatus("Mirrored grip pads created, then mirror mode was turned off.");
    },
  },
  {
    title: "8. Apply materials and color",
    target: '[data-panel="shape"]',
    tab: "shape",
    summary: "Use material choices to show what parts are structural, tactile, transparent, or decorative.",
    points: [
      "Plastic is a good default for housings.",
      "Metal reads well for bases, axles, fasteners, and controls.",
      "Rubber is useful for grips, wheels, feet, and pads.",
      "Glass uses transparency for screens, covers, and light pipes.",
    ],
    tryText: "Select the main housing and apply a polished plastic color.",
    actionLabel: "Style housing",
    run: () => {
      const body = partsGroup.children.find((part) => part.userData.name === "Main Housing");
      if (!body) return;
      selectPart(body);
      body.userData.color = "#5ea1ff";
      body.userData.material = "plastic";
      body.userData.opacity = 1;
      body.material.dispose();
      body.material = makeMaterial(body.userData.color, body.userData.material, body.userData.opacity);
      commitHistory();
      updateAll();
      activateTab("shape");
    },
  },
  {
    title: "9. Duplicate for fast variation",
    target: ".toolbar",
    summary: "Duplicate lets you create repeated features without rebuilding each one from the part library.",
    points: [
      "Select an existing part before duplicating.",
      "The copy is offset so it is easy to grab.",
      "Rename or resize the copy when it represents a different feature.",
    ],
    tryText: "Duplicate the side control into a second control.",
    actionLabel: "Duplicate control",
    run: () => {
      const control = partsGroup.children.find((part) => part.userData.name === "Side Control");
      if (!control) return;
      selectPart(control);
      duplicateSelected();
      const copy = selected();
      if (!copy) return;
      copy.userData.name = "Secondary Control";
      copy.name = "Secondary Control";
      copy.position.set(58, 34, 24);
      copy.userData.basePosition.copy(copy.position);
      updateLabel(copy);
      commitHistory();
      updateAll();
    },
  },
  {
    title: "10. Inspect the assembly",
    target: ".timeline",
    summary: "Use exploded view and camera focus to check whether the design reads clearly from all sides.",
    points: [
      "Explode separates parts without permanently changing their saved base positions.",
      "Fit returns the camera to the selected part or whole model.",
      "Use orbit and zoom to inspect edges, overlaps, and proportions.",
    ],
    tryText: "Explode the assembly and fit the camera.",
    actionLabel: "Inspect",
    run: () => {
      const slider = document.querySelector("#explode");
      slider.value = 90;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      fitView(null);
    },
  },
  {
    title: "11. Run prototype checks",
    target: '[data-panel="checks"]',
    tab: "checks",
    summary: "Check the obvious problems before saving the project.",
    points: [
      "Thin parts under 3 mm are flagged.",
      "Parts below the ground plane are flagged.",
      "Nearly opaque glass materials are flagged.",
      "Resolve warnings before using the STL as a serious manufacturing handoff.",
    ],
    tryText: "Open the Checks tab and refresh warnings.",
    actionLabel: "Run checks",
    run: () => {
      activateTab("checks");
      updateWarnings();
      setStatus("Prototype checks refreshed.");
    },
  },
  {
    title: "12. Return to assembled view",
    target: ".timeline",
    summary: "Before saving, return the model to its assembled position so exports represent the finished prototype.",
    points: [
      "Set Explode back to 0 mm.",
      "Focus the full model.",
      "Confirm the parts list contains only the pieces you want saved.",
    ],
    tryText: "Reset exploded view and focus the full model.",
    actionLabel: "Assemble",
    run: () => {
      const slider = document.querySelector("#explode");
      slider.value = 0;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      fitView(null);
      setStatus("Prototype returned to assembled view.");
    },
  },
  {
    title: "13. Save the finished project",
    target: ".project-actions",
    summary: "Save the editable project first; export STL when you also need a mesh handoff.",
    points: [
      "JSON is the editable Prototype Forge project format.",
      "STL is the mesh format for slicers, CAD import, or review tools.",
      "Autosave already protects the browser session, but downloaded JSON is the portable project file.",
      "After saving JSON, use Export STL if the prototype is ready for downstream tooling.",
    ],
    tryText: "Download the finished editable JSON project.",
    actionLabel: "Save JSON",
    run: () => {
      exportJson();
      setStatus("Finished project saved as editable JSON. Use Export STL for a mesh handoff.");
    },
  },
];

const id = () => `part-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const MAX_IMPORT_BYTES = 2_000_000;
const MAX_IMPORTED_PARTS = 250;
const VALID_UNITS = new Set(["mm", "in"]);
const VALID_PART_KINDS = new Set(Object.keys(partDefaults));
const VALID_MATERIALS = new Set(Object.keys(materialPresets));
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function boundedNumber(value, fallback, min, max) {
  return THREE.MathUtils.clamp(finiteNumber(value, fallback), min, max);
}

function safeText(value, fallback, maxLength = 80) {
  const text = typeof value === "string" ? value.trim() : "";
  return (text || fallback).slice(0, maxLength);
}

function normalizeColor(value, fallback) {
  return typeof value === "string" && HEX_COLOR.test(value) ? value : fallback;
}

function normalizeMaterial(value, fallback) {
  return VALID_MATERIALS.has(value) ? value : fallback;
}

function normalizeVector(value, fallback, options = {}) {
  const { min = -5000, max = 5000 } = options;
  const source = Array.isArray(value) ? value : fallback;
  return [0, 1, 2].map((index) => boundedNumber(source[index], fallback[index] ?? 0, min, max));
}

function normalizePartInput(rawPart, index = 0) {
  if (!rawPart || typeof rawPart !== "object" || Array.isArray(rawPart)) {
    throw new Error(`Part ${index + 1} is not a valid object.`);
  }

  if (!VALID_PART_KINDS.has(rawPart.kind)) {
    throw new Error(`Part ${index + 1} has an unsupported kind.`);
  }

  const defaults = partDefaults[rawPart.kind];
  const material = normalizeMaterial(rawPart.material, defaults.material);
  return {
    id: safeText(rawPart.id, id(), 64),
    kind: rawPart.kind,
    name: safeText(rawPart.name, defaults.name),
    position: normalizeVector(rawPart.position, defaults.position),
    rotation: normalizeVector(rawPart.rotation, defaults.rotation ?? [0, 0, 0], {
      min: -Math.PI * 8,
      max: Math.PI * 8,
    }),
    scale: normalizeVector(rawPart.scale, defaults.scale, { min: 1, max: 5000 }),
    color: normalizeColor(rawPart.color, defaults.color),
    material,
    opacity: boundedNumber(rawPart.opacity, materialPresets[material].opacity, 0.15, 1),
    reshape: normalizeReshape(rawPart.reshape),
  };
}

function normalizeSceneInput(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Project file must be a JSON object.");
  }

  const rawParts = data.parts ?? [];
  if (!Array.isArray(rawParts)) {
    throw new Error("Project file must contain a parts array.");
  }
  if (rawParts.length > MAX_IMPORTED_PARTS) {
    throw new Error(`Project file has too many parts. Limit is ${MAX_IMPORTED_PARTS}.`);
  }

  const seenIds = new Set();
  const parts = rawParts.map((part, index) => {
    const normalized = normalizePartInput(part, index);
    if (seenIds.has(normalized.id)) normalized.id = id();
    seenIds.add(normalized.id);
    return normalized;
  });

  return {
    version: finiteNumber(data.version, 1),
    unit: VALID_UNITS.has(data.unit) ? data.unit : "mm",
    parts,
  };
}

function persistAutosave(snapshot) {
  try {
    localStorage.setItem("prototype-forge-autosave", snapshot);
  } catch {
    setStatus("Autosave unavailable in this browser session.");
  }
}

function readAutosave() {
  try {
    return localStorage.getItem("prototype-forge-autosave");
  } catch {
    setStatus("Autosave restore unavailable in this browser session.");
    return null;
  }
}

function quarantineAutosave(snapshot) {
  try {
    localStorage.setItem("prototype-forge-autosave-corrupt", snapshot);
    localStorage.removeItem("prototype-forge-autosave");
  } catch {
    setStatus("Autosave cleanup unavailable in this browser session.");
  }
}

function disposeMaterial(material) {
  const materials = Array.isArray(material) ? material : [material];
  materials.forEach((entry) => {
    if (!entry) return;
    Object.values(entry).forEach((value) => {
      if (value?.isTexture) value.dispose();
    });
    entry.dispose?.();
  });
}

function disposeLabel(label) {
  if (!label) return;
  label.material?.map?.dispose?.();
  label.material?.dispose?.();
}

function removeLabelForPart(part) {
  const label = labelsGroup.children.find((item) => item.userData.partId === part.userData.id);
  if (!label) return;
  labelsGroup.remove(label);
  disposeLabel(label);
  part.userData.label = null;
}

function clearLabels() {
  labelsGroup.children.slice().forEach((label) => {
    labelsGroup.remove(label);
    disposeLabel(label);
  });
}

function disposePart(part) {
  removeLabelForPart(part);
  partsGroup.remove(part);
  part.geometry?.dispose?.();
  disposeMaterial(part.material);
}

function clearSceneParts() {
  transform.detach();
  partsGroup.children.slice().forEach(disposePart);
  clearLabels();
  state.selectedId = null;
}

function setSnapEnabled(enabled) {
  state.snap = enabled;
  transform.setTranslationSnap(enabled ? 5 : null);
  transform.setRotationSnap(enabled ? THREE.MathUtils.degToRad(15) : null);
  document.querySelectorAll('[data-action="toggle-snap"]').forEach((button) => {
    button.setAttribute("aria-pressed", String(enabled));
  });
}

function setGridVisible(visible) {
  grid.visible = visible;
  document.querySelectorAll('[data-action="toggle-grid"]').forEach((button) => {
    button.setAttribute("aria-pressed", String(visible));
  });
}

function updateActionStates() {
  const hasSelection = Boolean(selected());
  const hasParts = partsGroup.children.length > 0;
  document.querySelectorAll('[data-action="duplicate"], [data-action="delete"], [data-action="center"]').forEach((button) => {
    button.disabled = !hasSelection;
  });
  document.querySelectorAll('[data-action="export-stl"]').forEach((button) => {
    button.disabled = !hasParts;
  });
  document.querySelectorAll('[data-action="undo"]').forEach((button) => {
    button.disabled = state.history.length < 2;
  });
  document.querySelectorAll('[data-action="redo"]').forEach((button) => {
    button.disabled = state.future.length === 0;
  });
}

const selected = () => partsGroup.children.find((part) => part.userData.id === state.selectedId) ?? null;
const toDisplay = (value) => (state.unit === "in" ? value / 25.4 : value);
const fromDisplay = (value) => (state.unit === "in" ? value * 25.4 : value);
const unitSuffix = () => state.unit;
const round = (value, digits = 1) => Number.parseFloat(value).toFixed(digits).replace(/\.0$/, "");
const defaultReshape = () => ({
  taperX: 0,
  taperZ: 0,
  bottomTaperX: 0,
  bottomTaperZ: 0,
  shearX: 0,
  shearZ: 0,
  bendX: 0,
  bendZ: 0,
  bulge: 0,
  twist: 0,
});

function normalizeReshape(reshape = {}) {
  return {
    taperX: THREE.MathUtils.clamp(Number(reshape.taperX) || 0, -80, 160),
    taperZ: THREE.MathUtils.clamp(Number(reshape.taperZ) || 0, -80, 160),
    bottomTaperX: THREE.MathUtils.clamp(Number(reshape.bottomTaperX) || 0, -80, 160),
    bottomTaperZ: THREE.MathUtils.clamp(Number(reshape.bottomTaperZ) || 0, -80, 160),
    shearX: THREE.MathUtils.clamp(Number(reshape.shearX) || 0, -100, 100),
    shearZ: THREE.MathUtils.clamp(Number(reshape.shearZ) || 0, -100, 100),
    bendX: THREE.MathUtils.clamp(Number(reshape.bendX) || 0, -120, 120),
    bendZ: THREE.MathUtils.clamp(Number(reshape.bendZ) || 0, -120, 120),
    bulge: THREE.MathUtils.clamp(Number(reshape.bulge) || 0, -80, 160),
    twist: THREE.MathUtils.clamp(Number(reshape.twist) || 0, -240, 240),
  };
}

function applyReshapeToGeometry(geometry, reshapeInput) {
  const reshape = normalizeReshape(reshapeInput);
  const position = geometry.attributes.position;
  const topXFactor = Math.max(0.08, 1 + reshape.taperX / 100);
  const topZFactor = Math.max(0.08, 1 + reshape.taperZ / 100);
  const bottomXFactor = Math.max(0.08, 1 + reshape.bottomTaperX / 100);
  const bottomZFactor = Math.max(0.08, 1 + reshape.bottomTaperZ / 100);
  const shearX = reshape.shearX / 100;
  const shearZ = reshape.shearZ / 100;
  const bendX = reshape.bendX / 100;
  const bendZ = reshape.bendZ / 100;
  const bulge = reshape.bulge / 100;
  const twist = THREE.MathUtils.degToRad(reshape.twist);

  for (let index = 0; index < position.count; index += 1) {
    const y = position.getY(index);
    const topWeight = THREE.MathUtils.clamp(y + 0.5, 0, 1);
    const bottomWeight = 1 - topWeight;
    const centerWeight = Math.sin(Math.PI * topWeight);
    const xFactor = bottomXFactor * bottomWeight + topXFactor * topWeight + bulge * centerWeight;
    const zFactor = bottomZFactor * bottomWeight + topZFactor * topWeight + bulge * centerWeight;
    let x = position.getX(index) * Math.max(0.08, xFactor);
    let z = position.getZ(index) * Math.max(0.08, zFactor);
    x += shearX * topWeight;
    z += shearZ * topWeight;
    x += bendX * centerWeight;
    z += bendZ * centerWeight;

    const angle = twist * topWeight;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    position.setXYZ(index, x * cos - z * sin, y, x * sin + z * cos);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createGeometry(kind, reshape) {
  let geometry;
  switch (kind) {
    case "cylinder":
    case "wheel":
    case "axle":
      geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 64, 24);
      break;
    case "sphere":
      geometry = new THREE.SphereGeometry(0.5, 64, 32);
      break;
    case "cone":
      geometry = new THREE.ConeGeometry(0.5, 1, 64, 24);
      break;
    default:
      geometry = new THREE.BoxGeometry(1, 1, 1, 14, 14, 14);
  }
  return applyReshapeToGeometry(geometry, reshape);
}

function rebuildPartGeometry(part) {
  part.geometry.dispose();
  part.geometry = createGeometry(part.userData.kind, part.userData.reshape);
}

function makeMaterial(color, type = "plastic", opacityOverride) {
  const preset = materialPresets[type] ?? materialPresets.plastic;
  const opacity = opacityOverride ?? preset.opacity;
  return new THREE.MeshStandardMaterial({
    color,
    roughness: preset.roughness,
    metalness: preset.metalness,
    transparent: opacity < 1,
    opacity,
    side: THREE.DoubleSide,
  });
}

function createLabel(part) {
  const canvasLabel = document.createElement("canvas");
  canvasLabel.width = 512;
  canvasLabel.height = 128;
  const ctx = canvasLabel.getContext("2d");
  if (!ctx) return null;
  ctx.clearRect(0, 0, canvasLabel.width, canvasLabel.height);
  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.fillRect(0, 18, canvasLabel.width, 82);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.strokeRect(0.5, 18.5, canvasLabel.width - 1, 81);
  ctx.fillStyle = "#eef2f7";
  ctx.font = "600 42px Inter, Arial";
  ctx.fillText(part.userData.name, 28, 72);

  const texture = new THREE.CanvasTexture(canvasLabel);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(80, 20, 1);
  sprite.userData.partId = part.userData.id;
  labelsGroup.add(sprite);
  return sprite;
}

function updateLabel(part) {
  removeLabelForPart(part);
  if (!state.showLabels) return;
  part.userData.label = createLabel(part);
}

function syncLabels() {
  clearLabels();
  if (!state.showLabels) return;
  partsGroup.children.forEach((part) => {
    part.userData.label = createLabel(part);
  });
}

function addPart(kind, options = {}) {
  if (!options.skipHistory) resetExplodeView();
  const partKind = VALID_PART_KINDS.has(kind) ? kind : "box";
  const defaults = partDefaults[partKind];
  const material = normalizeMaterial(options.material, defaults.material);
  const color = normalizeColor(options.color, defaults.color);
  const opacity = boundedNumber(options.opacity, materialPresets[material].opacity, 0.15, 1);
  const reshape = normalizeReshape(options.reshape);
  const part = new THREE.Mesh(
    createGeometry(partKind, reshape),
    makeMaterial(color, material, opacity),
  );
  part.castShadow = true;
  part.receiveShadow = true;
  part.name = safeText(options.name, defaults.name);
  part.position.fromArray(normalizeVector(options.position, defaults.position));
  part.rotation.fromArray(normalizeVector(options.rotation, defaults.rotation ?? [0, 0, 0], {
    min: -Math.PI * 8,
    max: Math.PI * 8,
  }));
  part.scale.fromArray(normalizeVector(options.scale, defaults.scale, { min: 1, max: 5000 }));
  part.userData = {
    id: safeText(options.id, id(), 64),
    kind: partKind,
    name: part.name,
    material,
    color,
    opacity,
    reshape,
    basePosition: part.position.clone(),
  };
  partsGroup.add(part);
  updateLabel(part);
  selectPart(part);

  if (state.mirrorX && !options.skipMirror) {
    const mirrorOptions = serializePart(part);
    mirrorOptions.id = id();
    mirrorOptions.name = `${part.userData.name} Mirror`;
    mirrorOptions.position[0] *= -1;
    addPart(partKind, { ...mirrorOptions, skipMirror: true });
    selectPart(part);
  }

  if (!options.skipHistory) commitHistory();
  setStatus(`${part.userData.name} added.`);
  return part;
}

function selectPart(part) {
  state.selectedId = part?.userData.id ?? null;
  if (part) {
    transform.attach(part);
    boxHelper.visible = true;
  } else {
    transform.detach();
    boxHelper.visible = false;
  }
  updateInspector();
  renderPartsList();
  updateActionStates();
}

function serializePart(part) {
  const savedPosition = part.userData.basePosition ?? part.position;
  return {
    id: part.userData.id,
    kind: part.userData.kind,
    name: part.userData.name,
    position: savedPosition.toArray(),
    rotation: [part.rotation.x, part.rotation.y, part.rotation.z],
    scale: part.scale.toArray(),
    color: part.userData.color,
    material: part.userData.material,
    opacity: part.userData.opacity,
    reshape: normalizeReshape(part.userData.reshape),
  };
}

function serializeScene() {
  return {
    version: 1,
    unit: state.unit,
    parts: partsGroup.children.map(serializePart),
  };
}

function loadScene(data, keepHistory = false) {
  const sceneData = normalizeSceneInput(data);
  clearSceneParts();
  transform.detach();
  state.selectedId = null;
  state.explode = 0;
  document.querySelector("#explode").value = 0;
  document.querySelector("#explode-value").textContent = "0 mm";
  state.unit = sceneData.unit;
  document.querySelector("#units").value = state.unit;
  sceneData.parts.forEach((part) => addPart(part.kind, { ...part, skipHistory: true, skipMirror: true }));
  selectPart(partsGroup.children.at(-1) ?? null);
  if (!keepHistory) {
    const snapshot = JSON.stringify(serializeScene());
    state.history = [snapshot];
    state.future = [];
    persistAutosave(snapshot);
  }
  updateAll();
}

function commitHistory() {
  if (state.isApplyingHistory) return;
  const snapshot = JSON.stringify(serializeScene());
  if (state.history.at(-1) !== snapshot) {
    state.history.push(snapshot);
    if (state.history.length > 80) state.history.shift();
    state.future = [];
    persistAutosave(snapshot);
    updateActionStates();
  }
}

function applyHistory(snapshot) {
  state.isApplyingHistory = true;
  try {
    loadScene(JSON.parse(snapshot), true);
  } finally {
    state.isApplyingHistory = false;
  }
}

function undo() {
  if (state.history.length < 2) return;
  const current = state.history.pop();
  state.future.push(current);
  applyHistory(state.history.at(-1));
  setStatus("Undo applied.");
}

function redo() {
  const next = state.future.pop();
  if (!next) return;
  state.history.push(next);
  applyHistory(next);
  setStatus("Redo applied.");
}

function duplicateSelected() {
  const part = selected();
  if (!part) return;
  resetExplodeView();
  const copy = serializePart(part);
  copy.id = id();
  copy.name = `${copy.name} Copy`;
  copy.position = [copy.position[0] + 18, copy.position[1] + 8, copy.position[2] + 18];
  addPart(copy.kind, copy);
}

function deleteSelected() {
  const part = selected();
  if (!part) return;
  resetExplodeView();
  disposePart(part);
  selectPart(partsGroup.children.at(-1) ?? null);
  commitHistory();
  setStatus("Part deleted.");
}

function centerSelected() {
  const part = selected();
  if (!part) return;
  resetExplodeView();
  part.position.set(0, part.scale.y / 2, 0);
  part.userData.basePosition.copy(part.position);
  commitHistory();
  updateAll();
}

function fitView(targetPart = selected()) {
  const box = new THREE.Box3();
  if (targetPart) box.setFromObject(targetPart);
  else box.setFromObject(partsGroup);
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const distance = Math.max(size.x, size.y, size.z, 120) * 2.25;
  const direction = new THREE.Vector3(0.78, 0.54, 0.9).normalize();
  camera.position.copy(center).add(direction.multiplyScalar(distance));
  orbit.target.copy(center);
  orbit.update();
}

function updateInspector() {
  const part = selected();
  document.querySelector("#selected-name").textContent = part?.userData.name ?? "No part selected";
  document.querySelector("#selected-kind").textContent = part
    ? `${part.userData.kind} / ${unitSuffix()}`
    : "Select a mesh in the viewport";

  const inputs = document.querySelectorAll("[data-vector], [data-reshape], #part-name, #part-color, #material, #opacity");
  inputs.forEach((input) => {
    input.disabled = !part;
  });

  if (!part) {
    document.querySelector("#part-name").value = "";
    document.querySelectorAll("[data-reshape]").forEach((input) => {
      input.value = "";
    });
    return;
  }

  document.querySelector("#part-name").value = part.userData.name;
  ["x", "y", "z"].forEach((axis) => {
    document.querySelector(`[data-vector="scale"][data-axis="${axis}"]`).value = round(toDisplay(part.scale[axis]));
    document.querySelector(`[data-vector="position"][data-axis="${axis}"]`).value = round(toDisplay(part.position[axis]));
  });
  document.querySelector("#part-color").value = part.userData.color;
  document.querySelector("#material").value = part.userData.material;
  document.querySelector("#opacity").value = part.userData.opacity;
  const reshape = normalizeReshape(part.userData.reshape);
  Object.entries(reshape).forEach(([key, value]) => {
    document.querySelector(`[data-reshape="${key}"]`).value = round(value);
  });
}

function updateMetrics() {
  const box = new THREE.Box3().setFromObject(partsGroup);
  const size = box.isEmpty() ? new THREE.Vector3() : box.getSize(new THREE.Vector3());
  const volumeMm3 = partsGroup.children.reduce((sum, part) => {
    const kindFactor = part.userData.kind === "sphere" ? 0.52 : part.userData.kind === "cylinder" || part.userData.kind === "wheel" || part.userData.kind === "axle" ? 0.78 : part.userData.kind === "cone" ? 0.26 : 1;
    return sum + part.scale.x * part.scale.y * part.scale.z * kindFactor;
  }, 0);
  const massG = volumeMm3 * 0.00118;
  document.querySelector("#metric-parts").textContent = partsGroup.children.length;
  document.querySelector("#metric-volume").textContent = `${round(volumeMm3 / 1000)} cm3`;
  document.querySelector("#metric-bounds").textContent = `${round(toDisplay(size.x))} x ${round(toDisplay(size.y))} x ${round(toDisplay(size.z))}`;
  document.querySelector("#metric-mass").textContent = `${round(massG)} g`;

  ghostBox.visible = state.ghost && !box.isEmpty();
  if (!box.isEmpty()) {
    const center = box.getCenter(new THREE.Vector3());
    const ghostSize = size.clone().addScalar(16);
    ghostBox.position.copy(center);
    ghostBox.scale.copy(ghostSize);
  }

  if (!box.isEmpty()) {
    boxHelper.box.copy(box);
  }
}

function updateWarnings() {
  const warnings = [];
  partsGroup.children.forEach((part) => {
    const min = Math.min(part.scale.x, part.scale.y, part.scale.z);
    const checkPosition = state.explode === 0 ? part.position : (part.userData.basePosition ?? part.position);
    if (min < 3) warnings.push(`${part.userData.name}: one dimension is under 3 mm.`);
    if (checkPosition.y - part.scale.y / 2 < -0.1) warnings.push(`${part.userData.name}: intersects below the ground plane.`);
    if (part.userData.material === "glass" && part.userData.opacity > 0.65) warnings.push(`${part.userData.name}: glass material is set nearly opaque.`);
  });
  if (partsGroup.children.length === 0) warnings.push("Add at least one part to begin checking the prototype.");
  if (warnings.length === 0) warnings.push("No obvious geometry issues found.");

  const list = document.querySelector("#warnings");
  list.replaceChildren();
  warnings.forEach((warning) => {
    const item = document.createElement("div");
    item.className = "warning";
    item.textContent = warning;
    list.appendChild(item);
  });
}

function renderPartsList() {
  const list = document.querySelector("#parts-list");
  if (state.activeHelpControl && list.contains(state.activeHelpControl)) {
    hideFunctionHelp(state.activeHelpControl);
  }
  list.replaceChildren();
  partsGroup.children.forEach((part) => {
    const row = document.createElement("button");
    row.className = `part-row${part.userData.id === state.selectedId ? " is-selected" : ""}`;
    row.type = "button";
    const swatch = document.createElement("i");
    swatch.className = "swatch";
    swatch.style.background = part.userData.color;
    const name = document.createElement("span");
    name.textContent = part.userData.name;
    const kind = document.createElement("small");
    kind.textContent = part.userData.kind;
    row.append(swatch, name, kind);
    row.addEventListener("click", () => selectPart(part));
    list.appendChild(row);
  });
}

function updateExplode() {
  const amount = Number(document.querySelector("#explode").value);
  state.explode = amount;
  document.querySelector("#explode-value").textContent = `${amount} mm`;
  partsGroup.children.forEach((part, index) => {
    const base = part.userData.basePosition ?? part.position;
    const angle = (index / Math.max(partsGroup.children.length, 1)) * Math.PI * 2;
    const offset = new THREE.Vector3(Math.cos(angle), 0.18, Math.sin(angle)).multiplyScalar(amount);
    part.position.copy(base).add(offset);
  });
  updateAll(false);
}

function resetExplodeView() {
  if (state.explode === 0) return false;
  document.querySelector("#explode").value = 0;
  updateExplode();
  return true;
}

function updateAll(syncInspector = true) {
  updateMetrics();
  updateWarnings();
  renderPartsList();
  if (syncInspector) updateInspector();
  updateActionStates();
}

function setStatus(message) {
  document.querySelector("#status").textContent = message;
}

function findHelpControl(target) {
  return target.closest?.(
    "button, .part-row, .tutorial-topic, select, input:not(.hidden-file), label[for], canvas",
  );
}

function describeHelpControl(control) {
  if (!control) return "";
  const labeledInput = control.matches("label[for]") ? document.getElementById(control.htmlFor) : null;
  const source = labeledInput ?? control;
  let text = "";

  if (source.dataset.help) text = source.dataset.help;
  else if (source.dataset.action) text = functionHelp.actions[source.dataset.action] ?? "";
  else if (source.dataset.add) text = functionHelp.adds[source.dataset.add] ?? "";
  else if (source.dataset.mode) text = functionHelp.modes[source.dataset.mode] ?? "";
  else if (source.dataset.tab) text = functionHelp.tabs[source.dataset.tab] ?? "";
  else if (source.dataset.tutorialClose !== undefined) text = functionHelp.tutorial.close;
  else if (source.dataset.tutorialPrev !== undefined) text = functionHelp.tutorial.prev;
  else if (source.dataset.tutorialTry !== undefined) text = functionHelp.tutorial.try;
  else if (source.dataset.tutorialNext !== undefined) text = functionHelp.tutorial.next;
  else if (source.classList.contains("part-row")) text = "Select this part in the assembly for editing and transform controls.";
  else if (source.classList.contains("tutorial-topic")) text = "Jump directly to this Guide or Coach step.";
  else if (source.id) text = functionHelp.ids[source.id] ?? "";
  else text = source.getAttribute("aria-label") || source.getAttribute("title") || source.textContent.trim();

  if (source.disabled) {
    return text ? `Currently disabled. ${text}` : "Currently disabled.";
  }
  return text;
}

function positionFunctionHelp(control) {
  const tooltip = document.querySelector("#function-help");
  const rect = control.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  const gap = 10;
  let left = rect.left + rect.width / 2 - tooltipRect.width / 2;
  let top = rect.bottom + gap;

  if (top + tooltipRect.height > window.innerHeight - gap) {
    top = rect.top - tooltipRect.height - gap;
  }
  left = THREE.MathUtils.clamp(left, gap, window.innerWidth - tooltipRect.width - gap);
  top = THREE.MathUtils.clamp(top, gap, window.innerHeight - tooltipRect.height - gap);

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

function suppressNativeTitle(control) {
  if (!control?.hasAttribute("title") || control.dataset.nativeTitle) return;
  control.dataset.nativeTitle = control.getAttribute("title");
  control.removeAttribute("title");
}

function restoreNativeTitle(control) {
  if (!control?.dataset.nativeTitle) return;
  control.setAttribute("title", control.dataset.nativeTitle);
  delete control.dataset.nativeTitle;
}

function showFunctionHelp(control) {
  const tooltip = document.querySelector("#function-help");
  const text = describeHelpControl(control);
  if (!text) return;
  if (state.activeHelpControl && state.activeHelpControl !== control) {
    restoreNativeTitle(state.activeHelpControl);
  }
  state.activeHelpControl = control;
  suppressNativeTitle(control);
  tooltip.textContent = text;
  tooltip.classList.add("is-visible");
  tooltip.setAttribute("aria-hidden", "false");
  positionFunctionHelp(control);
}

function hideFunctionHelp(control = state.activeHelpControl) {
  if (!control || control !== state.activeHelpControl) return;
  const tooltip = document.querySelector("#function-help");
  restoreNativeTitle(control);
  state.activeHelpControl = null;
  tooltip.classList.remove("is-visible");
  tooltip.setAttribute("aria-hidden", "true");
}

function activateTab(tabName) {
  document.querySelectorAll("[data-tab]").forEach((tab) => {
    const isSelected = tab.dataset.tab === tabName;
    tab.setAttribute("aria-selected", String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
  });
  document.querySelectorAll("[data-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.panel !== tabName;
  });
}

function clearTutorialHighlight() {
  document.querySelectorAll(".tutorial-highlight").forEach((node) => {
    node.classList.remove("tutorial-highlight");
  });
}

function setModalBackgroundInert(isInert) {
  document.querySelectorAll(".topbar, .workspace, .statusbar").forEach((element) => {
    if (isInert) {
      element.setAttribute("aria-hidden", "true");
      element.inert = true;
    } else {
      element.removeAttribute("aria-hidden");
      element.inert = false;
    }
  });
}

function activeGuideSteps() {
  return state.tutorialMode === "workflow" ? projectWorkflowSteps : tutorialSteps;
}

function highlightTutorialTarget(step) {
  clearTutorialHighlight();
  if (step.tab) activateTab(step.tab);
  const target = document.querySelector(step.target);
  if (!target) return;
  target.classList.add("tutorial-highlight");
  target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
}

function buildTutorialNav() {
  const nav = document.querySelector("#tutorial-nav");
  const steps = activeGuideSteps();
  if (state.activeHelpControl && nav.contains(state.activeHelpControl)) {
    hideFunctionHelp(state.activeHelpControl);
  }
  nav.replaceChildren();
  steps.forEach((step, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tutorial-topic";
    button.dataset.step = String(index);
    button.setAttribute("aria-current", String(index === state.tutorialIndex));

    const number = document.createElement("span");
    number.textContent = String(index + 1).padStart(2, "0");
    const label = document.createElement("strong");
    label.textContent = step.title;
    button.append(number, label);

    button.addEventListener("click", () => renderTutorial(index));
    nav.appendChild(button);
  });
}

function renderTutorial(index = state.tutorialIndex) {
  const steps = activeGuideSteps();
  state.tutorialIndex = THREE.MathUtils.clamp(index, 0, steps.length - 1);
  const step = steps[state.tutorialIndex];
  document.querySelector(".tutorial-eyebrow").textContent =
    state.tutorialMode === "workflow" ? "Guided creation flow" : "Complete walkthrough";
  document.querySelector("#tutorial-title").textContent =
    state.tutorialMode === "workflow" ? "Build and save a prototype step by step" : "Learn every Prototype Forge function";
  document.querySelector("#tutorial-step-count").textContent = `Step ${state.tutorialIndex + 1} of ${steps.length}`;
  const progress = document.querySelector("#tutorial-progress");
  progress.max = steps.length;
  progress.value = state.tutorialIndex + 1;
  document.querySelector("#tutorial-step-title").textContent = step.title;
  document.querySelector("#tutorial-step-summary").textContent = step.summary;

  const points = document.querySelector("#tutorial-step-points");
  points.replaceChildren();
  step.points.forEach((point) => {
    const item = document.createElement("p");
    item.textContent = point;
    points.appendChild(item);
  });

  document.querySelector("#tutorial-step-try").textContent = step.tryText;
  document.querySelector("[data-tutorial-prev]").disabled = state.tutorialIndex === 0;
  document.querySelector("[data-tutorial-next]").textContent =
    state.tutorialIndex === steps.length - 1 ? "Finish" : "Next";
  document.querySelector("[data-tutorial-try]").textContent =
    step.actionLabel ?? (state.tutorialMode === "workflow" ? "Do step" : "Try this");

  buildTutorialNav();
  highlightTutorialTarget(step);
}

function openTutorial(index = 0, mode = "guide") {
  const tutorial = document.querySelector("#tutorial");
  const dialog = tutorial.querySelector(".tutorial-dialog");
  state.tutorialReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.tutorialMode = mode;
  tutorial.classList.toggle("is-coach", mode === "workflow");
  dialog.setAttribute("aria-modal", String(mode !== "workflow"));
  dialog.setAttribute("role", mode === "workflow" ? "region" : "dialog");
  tutorial.classList.add("is-open");
  tutorial.setAttribute("aria-hidden", "false");
  renderTutorial(index);
  document.querySelector("[data-tutorial-close]").focus();
  setModalBackgroundInert(mode !== "workflow");
  setStatus(
    mode === "workflow"
      ? "Project Coach opened. Use Do step to build the prototype from blank project to saved file."
      : "Walkthrough opened. Use Next, Previous, or the topic list to explore every function.",
  );
}

function closeTutorial() {
  const tutorial = document.querySelector("#tutorial");
  const wasWorkflow = state.tutorialMode === "workflow";
  tutorial.classList.remove("is-open");
  tutorial.classList.remove("is-coach");
  tutorial.setAttribute("aria-hidden", "true");
  setModalBackgroundInert(false);
  clearTutorialHighlight();
  if (state.tutorialReturnFocus?.isConnected) {
    state.tutorialReturnFocus.focus();
  }
  state.tutorialReturnFocus = null;
  setStatus(wasWorkflow ? "Project Coach closed." : "Walkthrough closed.");
}

function trapTutorialFocus(event) {
  if (event.key !== "Tab" || state.tutorialMode === "workflow") return false;
  const dialog = document.querySelector(".tutorial-dialog");
  const focusable = Array.from(
    dialog.querySelectorAll("button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])"),
  ).filter((element) => element.offsetParent !== null);
  if (focusable.length === 0) return false;

  const first = focusable[0];
  const last = focusable.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
    return true;
  }
  if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
    return true;
  }
  return false;
}

function runTutorialStep() {
  const step = activeGuideSteps()[state.tutorialIndex];
  step.run?.();
  highlightTutorialTarget(step);
  setStatus(`${state.tutorialMode === "workflow" ? "Project Coach" : "Tutorial"} action: ${step.tryText}`);
}

function download(filename, content, type = "application/octet-stream") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function exportJson() {
  download("prototype-forge-model.json", JSON.stringify(serializeScene(), null, 2), "application/json");
  setStatus("Prototype JSON exported.");
}

function withAssembledPositions(callback) {
  const currentPositions = partsGroup.children.map((part) => part.position.clone());
  partsGroup.children.forEach((part) => {
    part.position.copy(part.userData.basePosition ?? part.position);
  });
  try {
    partsGroup.updateMatrixWorld(true);
    return callback();
  } finally {
    partsGroup.children.forEach((part, index) => {
      part.position.copy(currentPositions[index]);
    });
    partsGroup.updateMatrixWorld(true);
  }
}

function exportStl() {
  if (partsGroup.children.length === 0) {
    setStatus("Add at least one part before exporting STL.");
    return;
  }
  const exporter = new STLExporter();
  const stl = withAssembledPositions(() => exporter.parse(partsGroup, { binary: false }));
  download("prototype-forge-model.stl", stl, "model/stl");
  setStatus("STL exported.");
}

function loadPreset(name) {
  const presets = {
    device: [
      ["plate", { name: "Back Shell", scale: [130, 8, 76], position: [0, 4, 0], color: "#334155" }],
      ["screen", { name: "Touch Display", scale: [100, 6, 58], position: [0, 17, -4], color: "#111827" }],
      ["box", { name: "Side Button", scale: [8, 10, 24], position: [70, 18, 0], color: "#8ee6c8" }],
    ],
    stand: [
      ["plate", { name: "Base Plate", scale: [150, 10, 100], position: [0, 5, 0], color: "#64748b" }],
      ["axle", { name: "Support Arm", scale: [18, 120, 18], position: [0, 70, 0], rotation: [0, 0, THREE.MathUtils.degToRad(22)] }],
      ["box", { name: "Top Clamp", scale: [80, 22, 26], position: [45, 128, 0], color: "#67a6ff" }],
    ],
    cart: [
      ["plate", { name: "Deck", scale: [180, 10, 110], position: [0, 55, 0], color: "#94a3b8" }],
      ["wheel", { name: "Wheel FL", position: [-72, 32, 44] }],
      ["wheel", { name: "Wheel FR", position: [72, 32, 44] }],
      ["wheel", { name: "Wheel BL", position: [-72, 32, -44] }],
      ["wheel", { name: "Wheel BR", position: [72, 32, -44] }],
    ],
  };

  if (!presets[name]) return;
  resetExplodeView();
  clearSceneParts();
  presets[name].forEach(([kind, options]) => addPart(kind, { ...options, skipHistory: true }));
  selectPart(partsGroup.children[0] ?? null);
  fitView(null);
  commitHistory();
  setStatus(`${name} preset loaded.`);
}

function setCameraMode(isOrtho) {
  const oldCamera = camera;
  const size = renderer.getSize(new THREE.Vector2());
  if (isOrtho) {
    const width = Math.max(size.x, 1);
    const height = Math.max(size.y, 1);
    const span = 320;
    orthoCamera.left = (-span * width) / height;
    orthoCamera.right = (span * width) / height;
    orthoCamera.top = span;
    orthoCamera.bottom = -span;
    orthoCamera.position.copy(oldCamera.position);
    orthoCamera.quaternion.copy(oldCamera.quaternion);
    orthoCamera.updateProjectionMatrix();
    camera = orthoCamera;
  } else {
    perspectiveCamera.position.copy(oldCamera.position);
    perspectiveCamera.quaternion.copy(oldCamera.quaternion);
    camera = perspectiveCamera;
  }
  orbit.object = camera;
  transform.camera = camera;
  orbit.update();
}

function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width));
  const height = Math.max(1, Math.floor(rect.height));
  renderer.setSize(width, height, false);
  perspectiveCamera.aspect = width / height;
  perspectiveCamera.updateProjectionMatrix();
  if (camera === orthoCamera) setCameraMode(true);
  if (state.activeHelpControl) positionFunctionHelp(state.activeHelpControl);
}

function hitTest(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObjects(partsGroup.children, false)[0]?.object ?? null;
}

document.querySelectorAll("[data-add]").forEach((button) => {
  button.addEventListener("click", () => addPart(button.dataset.add));
});

document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    const mode = button.dataset.mode;
    transform.setMode(mode);
    document.querySelectorAll("[data-mode]").forEach((other) => {
      other.setAttribute("aria-pressed", String(other === button));
    });
  });
});

document.querySelectorAll("[data-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    if (action === "undo") undo();
    if (action === "redo") redo();
    if (action === "duplicate") duplicateSelected();
    if (action === "delete") deleteSelected();
    if (action === "focus") fitView();
    if (action === "center") centerSelected();
    if (action === "reset-reshape") {
      const part = selected();
      if (part) {
        part.userData.reshape = defaultReshape();
        rebuildPartGeometry(part);
        commitHistory();
        updateAll();
        setStatus("Selected part reshape reset.");
      }
    }
    if (action === "new") loadScene({ unit: state.unit, parts: [] });
    if (action === "export-json") exportJson();
    if (action === "export-stl") exportStl();
    if (action === "import") document.querySelector("#file-input").click();
    if (action === "tutorial") openTutorial(0, "guide");
    if (action === "project-coach") openTutorial(0, "workflow");
    if (action === "toggle-grid") {
      setGridVisible(!grid.visible);
    }
    if (action === "toggle-ghost") {
      state.ghost = !state.ghost;
      button.setAttribute("aria-pressed", String(state.ghost));
      updateMetrics();
    }
    if (action === "toggle-snap") {
      setSnapEnabled(!state.snap);
    }
  });
});

document.querySelectorAll("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    activateTab(button.dataset.tab);
  });
});

document.querySelector("[data-tutorial-close]").addEventListener("click", closeTutorial);
document.querySelector("#tutorial").addEventListener("click", (event) => {
  if (event.target.id === "tutorial") closeTutorial();
});
document.querySelector("[data-tutorial-prev]").addEventListener("click", () => {
  renderTutorial(state.tutorialIndex - 1);
});
document.querySelector("[data-tutorial-next]").addEventListener("click", () => {
  if (state.tutorialIndex === activeGuideSteps().length - 1) closeTutorial();
  else renderTutorial(state.tutorialIndex + 1);
});
document.querySelector("[data-tutorial-try]").addEventListener("click", runTutorialStep);

document.addEventListener("pointerover", (event) => {
  const control = findHelpControl(event.target);
  if (!control || control.contains(event.relatedTarget)) return;
  showFunctionHelp(control);
});

document.addEventListener("pointerout", (event) => {
  const control = findHelpControl(event.target);
  if (!control || control.contains(event.relatedTarget)) return;
  hideFunctionHelp(control);
});

document.addEventListener("focusin", (event) => {
  const control = findHelpControl(event.target);
  if (control) showFunctionHelp(control);
});

document.addEventListener("focusout", (event) => {
  const control = findHelpControl(event.target);
  if (control) hideFunctionHelp(control);
});

window.addEventListener("scroll", () => {
  if (state.activeHelpControl) positionFunctionHelp(state.activeHelpControl);
}, true);

document.querySelectorAll("[data-vector]").forEach((input) => {
  input.addEventListener("change", () => {
    const part = selected();
    if (!part) return;
    resetExplodeView();
    const value = fromDisplay(Number(input.value) || 0);
    part[input.dataset.vector][input.dataset.axis] = input.dataset.vector === "scale" ? Math.max(1, value) : value;
    part.userData.basePosition.copy(part.position);
    commitHistory();
    updateAll();
  });
});

document.querySelectorAll("[data-reshape]").forEach((input) => {
  input.addEventListener("change", () => {
    const part = selected();
    if (!part) return;
    resetExplodeView();
    part.userData.reshape = normalizeReshape({
      ...part.userData.reshape,
      [input.dataset.reshape]: input.value,
    });
    rebuildPartGeometry(part);
    commitHistory();
    updateAll();
  });
});

document.querySelector("#part-name").addEventListener("change", (event) => {
  const part = selected();
  if (!part) return;
  part.userData.name = safeText(event.target.value, part.userData.name);
  part.name = part.userData.name;
  event.target.value = part.userData.name;
  updateLabel(part);
  commitHistory();
  updateAll();
});

document.querySelector("#part-color").addEventListener("input", (event) => {
  const part = selected();
  if (!part) return;
  part.userData.color = event.target.value;
  part.material.color.set(event.target.value);
  updateAll(false);
});

document.querySelector("#part-color").addEventListener("change", commitHistory);

document.querySelector("#material").addEventListener("change", (event) => {
  const part = selected();
  if (!part) return;
  part.userData.material = event.target.value;
  part.material.dispose();
  part.material = makeMaterial(part.userData.color, part.userData.material, part.userData.opacity);
  commitHistory();
  updateAll();
});

document.querySelector("#opacity").addEventListener("change", (event) => {
  const part = selected();
  if (!part) return;
  part.userData.opacity = THREE.MathUtils.clamp(Number(event.target.value) || 1, 0.15, 1);
  part.material.opacity = part.userData.opacity;
  part.material.transparent = part.userData.opacity < 1;
  commitHistory();
  updateAll();
});

document.querySelector("#units").addEventListener("change", (event) => {
  state.unit = event.target.value;
  commitHistory();
  updateAll();
});

document.querySelector("#preset").addEventListener("change", (event) => loadPreset(event.target.value));
document.querySelector("#mirror-x").addEventListener("change", (event) => {
  state.mirrorX = event.target.checked;
});
document.querySelector("#show-labels").addEventListener("change", (event) => {
  state.showLabels = event.target.checked;
  syncLabels();
});
document.querySelector("#ortho").addEventListener("change", (event) => setCameraMode(event.target.checked));
document.querySelector("#explode").addEventListener("input", updateExplode);

document.querySelector("#file-input").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (file.size > MAX_IMPORT_BYTES) {
      throw new Error("Project file is too large.");
    }
    loadScene(JSON.parse(await file.text()));
    setStatus(`${file.name} imported.`);
  } catch (error) {
    setStatus(`Import failed: ${error.message}`);
  } finally {
    event.target.value = "";
  }
});

renderer.domElement.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || transform.dragging) return;
  const part = hitTest(event);
  if (part) selectPart(part);
});

transform.addEventListener("dragging-changed", (event) => {
  orbit.enabled = !event.value;
});

transform.addEventListener("mouseDown", () => {
  resetExplodeView();
  partsGroup.children.forEach((part) => {
    part.userData.basePosition = part.position.clone();
  });
});

transform.addEventListener("mouseUp", () => {
  const part = selected();
  if (part) part.userData.basePosition.copy(part.position);
  commitHistory();
  updateAll();
});

transform.addEventListener("objectChange", () => updateAll());

window.addEventListener("keydown", (event) => {
  const tutorialOpen = document.querySelector("#tutorial").classList.contains("is-open");
  if (tutorialOpen && trapTutorialFocus(event)) return;
  if (event.key === "Escape" && tutorialOpen) {
    event.preventDefault();
    closeTutorial();
    return;
  }
  if (event.target.closest?.(".tutorial-dialog")) return;
  if (event.target.matches("input, select, textarea")) return;
  let handled = false;
  const key = event.key.toLowerCase();
  const hasCommandModifier = event.ctrlKey || event.metaKey || event.altKey;
  if (event.key === "Delete" || event.key === "Backspace") {
    deleteSelected();
    handled = true;
  }
  if (!hasCommandModifier && key === "g") {
    setGridVisible(!grid.visible);
    handled = true;
  }
  if (!hasCommandModifier && key === "s") {
    setSnapEnabled(!state.snap);
    handled = true;
  }
  if ((event.ctrlKey || event.metaKey) && key === "z" && !event.shiftKey) {
    undo();
    handled = true;
  }
  if (((event.ctrlKey || event.metaKey) && key === "y") || ((event.ctrlKey || event.metaKey) && event.shiftKey && key === "z")) {
    redo();
    handled = true;
  }
  if (handled) event.preventDefault();
});

function animate() {
  requestAnimationFrame(animate);
  orbit.update();
  labelsGroup.children.forEach((label) => {
    const part = partsGroup.children.find((item) => item.userData.id === label.userData.partId);
    if (!part) return;
    label.position.copy(part.position).add(new THREE.Vector3(0, part.scale.y / 2 + 18, 0));
  });
  renderer.render(scene, camera);
}

window.addEventListener("resize", resize);
resize();

const autosave = readAutosave();
if (autosave) {
  try {
    loadScene(JSON.parse(autosave));
    setStatus("Autosaved prototype restored.");
  } catch {
    quarantineAutosave(autosave);
    loadPreset("device");
    setStatus("Autosave could not be restored, so it was moved aside and a starter preset was loaded.");
  }
} else {
  loadPreset("device");
}
commitHistory();
fitView(null);
animate();
