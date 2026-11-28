# Lantern Courtyard

Run the scene generator from the repository root in Blender 5.2.1 LTS.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' -b --python-exit-code 1 --python art/blender/build-lantern-courtyard.py -- --output-dir "$env:TEMP/lantern-courtyard"
```

The script saves an editable `.blend`, an animated `.glb`, and a rendered PNG in the selected directory.
Pass `--skip-render` after `--` to export just the editable scene and GLB.
The GLB exports nodes `Lantern_01` through `Lantern_03` and one `_activate` clip for each node.

The browser loads the GLB from `apps/web/src/assets/lantern-courtyard.glb` and projects HTML controls onto the three stop anchors and three sound anchors.
After editing the scene, copy the new GLB into that path and check map drag, lantern playback, and all three camera views.
The browser uses `apps/web/src/assets/lantern-courtyard.webp` for the listening fallback on devices without WebGL.
To reproduce the web crop, use Pillow to open the 1440×900 render, crop to `(120, 15, 1320, 855)`, resize to 960×672 with Lanczos, and export WebP with quality 85 and method 6.
Check the control positions in `apps/web/src/styles.css` whenever the render camera or crop changes.
