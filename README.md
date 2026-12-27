# Material2D · 2D Material Workshop

[简体中文](README.zh-CN.md)

Generate height, tangent-space normal, and specular intensity maps from a single image, or export a packed texture for engine2d. The web app, Electron desktop client, MCP server, and Node.js CLI share the same [generation algorithm](src/maps.js). You can copy this directory independently. The tool runs without Flutter or other SakuraGame projects.

## Getting started

Use Node.js 24.x and pnpm 10.30.1. After cloning the repository, start the web server from the project root.

```sh
git clone https://github.com/raywang3543/Material2D.git
cd Material2D
./start-service.sh
```

On Windows, use `start-service.bat`. You can also run `pnpm start`. The scripts install dependencies and build the web app as needed. The default address is [http://127.0.0.1:7010/](http://127.0.0.1:7010/). Running the command again prints the existing server address. If another service owns the port, startup fails. Specify a port with `./start-service.sh 17010` or `start-service.bat 17010`. Press Ctrl+C to stop. Run `pnpm run build` to produce `dist/` for static HTTP hosting. The browser decodes, processes, and exports images locally without uploading them to the server.

## Dependency profiles

On a fresh checkout, `pnpm install --frozen-lockfile` installs the runtime. Web and desktop reuse `dist/`. MCP and the CLI run without a web build. MCP requests reuse the running service. From the runtime profile, builds release temporary packages on success or failure.

Use `pnpm run setup:build` to keep build tools or `pnpm run setup:dev` for the full development environment. Test scripts can select the latter automatically. After development or a previous full install, run `pnpm run setup:runtime` to remove local tooling and keep builds, the pnpm store and Electron.

## Electron desktop client

For standalone clones, the first launch installs Electron in `.electron/<version>/<platform>-<arch>/` inside the repository. As SakuraGame submodules, the seven tools share `ThirdParty/.electron/`. After updating, run `pnpm install --frozen-lockfile` to apply the Electron patch specified in the lockfile.

Install dependencies in the tool directory and run `pnpm run client`. Alternatively, use `./start-client.sh` on macOS or Linux or `start-client.bat` on Windows. These scripts run `pnpm install --frozen-lockfile` if dependencies are missing. Initial dependency installation and Electron download require internet access.

- A normal launch rebuilds automatically if build artifacts are missing or the source has changed. The desktop window loads local resources from `material2d://app/` without a web server.
- Use the File menu to open an image, export all maps, or load a material link copied from MCP. Press ⌘/Ctrl+O to open an image or ⌘/Ctrl+Shift+S to export all maps.
- For development, run `pnpm run dev` and then `pnpm run client:dev` in a second terminal to connect to Vite on port 7009.
- Run `pnpm run client:pack` to create an app for the current platform and architecture in `release/`. Rebuilding replaces the same target directory. The standalone app contains only the desktop editor. macOS builds use a local ad hoc signature and have no Apple notarization.

## MCP integration

Material2D provides a local stdio server. After running `pnpm install --frozen-lockfile`, merge the `material2d` entry from [mcp/mcp.json](mcp/mcp.json) into your client's `mcpServers` and replace the script path with its absolute local path. If the desktop host cannot find Node.js, set `command` to the absolute path of the Node.js 24 executable as well.

```json
{
  "mcpServers": {
    "material2d": {
      "command": "node",
      "args": ["/path/to/Material2D/mcp/server.mjs"]
    }
  }
}
```

The client starts the server automatically. Both the browser and Electron can stay closed. For manual debugging, run `pnpm run mcp`, which waits for standard input. Configure the host to launch the script directly with `node` to keep pnpm logs out of the protocol stream.

| Tool | Purpose |
| --- | --- |
| `list_material_options` | List material presets, channel conventions, parameter ranges, and defaults for materials and lighting |
| `image_info` | Read the format, byte count, alpha information, and dimensions after orientation correction |
| `preview_material` | Return a PNG preview. The `view` field defaults to `lit` or can select one of the four maps below. The longest edge `maxEdge` defaults to 640 and accepts 32–1024 |
| `generate_maps` | Return full-size PNGs and parameter JSON as base64, up to 4 MiB total before encoding |
| `export_maps` | Write full-size PNGs and parameter JSON to `outputDir` and return absolute paths. Export fails if any target file already exists |
| `create_editor_link` | Create a web or desktop link with material and lighting settings for further editing |

Supply one image source, using a local `path`, raw `base64`, or `"example": "court"`. Prefer absolute paths. MCP accepts PNG, JPEG, WebP, and AVIF images up to 32 MiB. The server accesses local files with the host process's permissions. Only `export_maps` writes files. Previews, embedded images, and generated results go back to the caller.

For example, pass the following arguments to `preview_material` to preview stone from Firefly Courtyard. Light coordinates x and y range from 0 to 1 with the origin at the top left. A light height of 27 means 27% of the image's longer side.

```json
{
  "example": "court",
  "preset": "stone",
  "params": { "strength": 5.5 },
  "light": { "x": 0.34, "y": 0.58, "height": 27, "color": "#ffda9c" }
}
```

To continue editing, pass the same arguments to `create_editor_link`. The default link points to `http://127.0.0.1:7010/`, which requires a running web server. For another port, set `baseUrl` to the actual address. On desktop, add `"baseUrl": "material2d://app/"`, copy the full URL, and choose File → Open Material Link from Clipboard. Omitting the source keeps the current image. Specifying `court` restores the built-in example. Images supplied via path or base64 can be up to 1 MiB. The link embeds the original image, so check its contents before sharing.

To export, pass the following arguments to `export_maps` with your own input and output paths. Omit `maps` to generate all four maps, `height`, `normal`, `specular`, and `engine2d`. Lighting affects only the preview and can be omitted from export calls.

```json
{
  "path": "/absolute/path/stone.png",
  "outputDir": "/absolute/path/stone-maps",
  "preset": "stone",
  "params": { "strength": 5.5 },
  "maps": ["engine2d"]
}
```

## Adjust the material

1. The editor opens with the original Firefly Courtyard image. Click Open Image, drop a file, or paste an image from the clipboard. PNG, JPEG, and WebP are recommended. Transparent backgrounds are supported. Images are limited to 8192 pixels per side and 16,777,216 pixels total. Animations are treated as still images.
2. Choose General, Rough Stone, Polished Metal, or Fine Fabric. Edit the values beside the sliders directly. Use the thumbnails at the bottom to inspect individual maps. Click Compare and drag the divider to see the original on the left. Enable Invert Height if bright areas should appear recessed.
3. Drag the light in the preview or click Auto Orbit. Click the crosshair to hide its marker. Zoom with the wheel and click the zoom percentage for a 100% view. Hold Space while dragging or drag with the middle button to pan. Light height and radius are percentages of the image's longer side.
4. In Export Maps, choose a single PNG or download a ZIP containing all four PNGs and material parameter JSON. Drop the JSON back into the window or use the file button beside the presets to restore settings. Switching images keeps material settings. Reset restores the selected preset. Light position and settings affect only the preview.

| Parameter | Effect |
| --- | --- |
| Height contrast, smoothing radius | Expand or compress the grayscale range and suppress brush strokes and noise at the original pixel scale |
| Bump strength, detail retention | Adjust normal tilt and the balance of fine detail and broad relief |
| Flip green channel | Switch the standard normal map from Y-down to Y-up. Packed maps always use engine2d's default orientation |
| Brightness threshold, specular intensity | Restrict reflective regions and adjust their brightness independently of height inversion |
| Tile edges | Sample across opposite edges. Use for tileable assets. Existing seams in the source remain visible |

### File formats

All maps are full-size 8-bit RGBA PNGs that preserve source alpha. Read data textures such as normals as linear values and avoid color correction or lossy compression.

| File suffix | Channel meaning |
| --- | --- |
| `_height.png` | Black is low and white is high. All three RGB channels are identical |
| `_normal.png` | RGB encodes XYZ in the range [-1, 1]. By default X points right, Y down, and Z toward the viewer |
| `_specular.png` | Black means no specular reflection and white means maximum reflection. Grayscale values mask intensity |
| `_engine2d.png` | RG stores normal XY and B stores specular intensity. Reconstruct positive Z at runtime |
| `_material.json` | Material parameters shared by the web app and CLI |

In engine2d, decode the packed map as a `ui.Image` and add it to the lighting layer with `lights.add(NormalSurface(image: map, bounds: worldRect, encoding: NormalEncoding.rgSpecular))`. Align its rectangle with the base image. Generation already applies bump strength, so start with `normalStrength: 1` and `flipY: false`. Configure lights, shadows, and ambient color separately in the scene.

## Command line

Run commands in the tool directory. By default, output goes to `<image-name>-maps/` beside the source and replaces files with matching names. Use `--out` to select another directory.

```sh
pnpm run bake public/court.webp --preset stone --out ./out
node cli.js public/court.webp --config ./out/court_material.json --out ./out-copy
node cli.js --help
```

Set `--preset` to `general`, `stone`, `metal`, or `fabric`. A full or partial configuration supplied with `--config` overrides the preset. This example creates shallower relief while retaining small highlights.

```json
{ "strength": 2.5, "smooth": 1, "threshold": 65, "gain": 1.4 }
```

## Processing and limitations

- The algorithm estimates height from luminance and applies alpha-weighted separable moving averages at two scales. Horizontal and vertical height differences yield unit normals. A smooth luminance threshold produces the specular mask. The algorithm works independently of scene coordinates, a fixed color range, or image size.
- A single image cannot uniquely determine actual height or material. Painted shadows and white prints can mislead the algorithm. Prefer evenly lit base-color images and retouch the grayscale map externally if needed. The original Firefly Courtyard demo uses special rules for bronze ornaments and stone joints, so the general presets give different results.
- The web app computes materials in a Web Worker. Moving the light updates only the lighting. WebGL 2 uses Lambert diffuse shading and Blinn–Phong highlights, with a Canvas 2D fallback when WebGL is disabled. The preview omits game-specific ambient masks, occluders, and cast shadows.
- Large previews are capped at about 2.1 megapixels and 1800 pixels on the longer side, or 780 pixels in Canvas 2D fallback mode. The bottom bar shows the reduced preview dimensions. Export regenerates maps at full resolution, so details can differ. Browsers and Sharp may also decode color spaces and partially transparent pixels slightly differently.

## Verification

Run `pnpm test` to check height and normal direction, transparent edges, specular response, tiling, parameter validation, CLI behavior, EXIF orientation, parameter round trips, and MCP subprocess calls. Use `pnpm run mcp:test` for MCP alone. On a desktop system, run `pnpm run client:test` to verify links, lighting, previews, and PNG export in a real Electron window. Run `pnpm run build` to check production builds for the browser and Worker.

The [court.webp](public/court.webp) example comes from the generated base image for the Firefly Courtyard API demo in [SakuraGame](https://github.com/raywang3543/SakuraGame). It is bundled for offline testing.
