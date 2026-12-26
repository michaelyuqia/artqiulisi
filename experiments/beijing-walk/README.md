# After the Kiln · Beijing

A private 3D walk with a shared camera for the gallery model and Gaussian captures. This source branch excludes image textures, trained clouds, the hand model and third-party binaries. The protected deployment carries the assets. Serve this folder from localhost or HTTPS after restoring the authorized assets directory. No build step is required.

## Navigation

Use WASD and drag, or hold the movement controls. Walk scan follows the capture poses. Movement interrupts the path. Scans on toggles the scan layer in the gallery. Entry and Aisle reset the camera. Works opens a detail, with optional local MediaPipe gesture input.

## Implementation

Three.js renders the walkable mesh, reflections and artwork picks. The WebGL 2 renderer in hybrid.js expands each 24-byte Gaussian to a covariance matrix and color, sorts by camera depth, projects to screen-space ellipses and normalizes accumulated color. Coverage uses position and orientation relative to the nearest recorded views. The modeled space supplies geometry outside that coverage. The model also drives collisions and selection, which can diverge from the splats.

The three interior placements are approximate similarity transforms. The two additional recordings use independent coordinates. No measured floor plan or continuous whole-building reconstruction is implied. Artwork surfaces and visitor gesture replays are interactive studies. Original artist process recordings are outside this build.

## Asset format

Each scanN.bin consists of little-endian 24-byte records. XYZ float32, three uint8 log radii decoded as exp(value / 16 - 12), one padding byte, normalized XYZW quaternion bytes centered at 128, RGBA bytes. Routes are embedded in index.html with [X,Y,Z,heading,pitch] in radians. The runtime loads 1.webp through 13.webp, three.js, test.js (MediaPipe Tasks Vision), vision.js, the ordered wasm-aa through wasm-ac fragments and hand.task from assets/. Serve JS with a JavaScript MIME type.

Keep this directory separate from the root website build. Use a dedicated protected Vercel project. Never commit private capture or catalog files.

## Filming route and portfolio

Open index.html#route to preview the proposed path. The four legs use the same studio coordinate system as the camera. Select a stage to start there. The outer passages have estimated clearances. Check the actual installation before filming. Side rooms remain unmapped. The right rear partition was shifted in the estimated model to allow passage.

The protected build also uses the field/ photographs and film-guide.pdf. Keep them outside source control. The independent research case study is in portfolio.html. The proposed artist trace and participant comparison have not been implemented.
