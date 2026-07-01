# Prototype Forge

A local Three.js platform for blocking out 3D prototype models.

## Run

```powershell
npm.cmd install
npm.cmd run dev
```

Open `http://127.0.0.1:5173/`.

## Production

```powershell
npm.cmd run build
npm.cmd start
```

`npm.cmd start` serves the built `dist` folder and respects the `PORT` environment variable when a host provides one.

## What It Does

- Add prototype primitives: blocks, tubes, spheres, cones, plates, wheels, axles, and screen modules.
- Move, rotate, and scale selected parts with viewport transform controls.
- Edit dimensions, position, material, color, opacity, units, part names, and precise mesh reshaping controls.
- Reshape selected objects with exact top/bottom taper, shear, bend, bulge/pinch, and twist values that are preserved in JSON and STL exports.
- Load starter presets for a handheld device, adjustable stand, or rolling cart.
- Toggle grid, snap, labels, mirrored new parts, orthographic view, and clearance envelope.
- Review live prototype checks for thin parts, ground-plane intersections, and material issues.
- Use exploded view to inspect assemblies.
- Autosave locally and export/import JSON or export the mesh as STL.
- Open the in-app Guide for a full walkthrough of every tool, tab, shortcut, export path, and recommended workflow.
- Use the Project Coach to build a prototype step by step from a blank project through final JSON save.
