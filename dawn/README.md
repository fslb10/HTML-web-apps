# From Darkness to Dawn

An interactive Holy Week lesson about the Paschal Mystery. The opening film, four narrated chapters, playable 3D garden, Scripture lenses, branching school scenario, and knowledge check all run from this directory.

Open the [GitHub Pages edition](https://fslb10.github.io/HTML-web-apps/dawn/) or serve the repository with any static HTTP server. From the repository root, run `python -m http.server 8000` and open `http://localhost:8000/dawn/`.

## Source and media

| Path | Contents |
| --- | --- |
| `index.html` | Lesson, dialogs, and accessible controls |
| `styles/` | Responsive layout, CSS motion, and SVG diagram styling |
| `scripts/` | Chapter player, Web Audio soundscape, Canvas sprites and particles, and Three.js scene |
| `data/` | Lesson text, audio cue timings, and activities |
| `assets/images/` | WebP chapter illustrations and poster |
| `assets/video/` | H.264 opening film and background loop, plus WebVTT captions |
| `assets/audio/` | Four neural narration tracks |
| `assets/animations/` | Animated GIF in the media viewer |
| `assets/models/` | JSON geometry parameters for the excavated tomb, olive grove, and lantern locations |
| `assets/fonts/`, `vendor/` | Local fonts, Three.js, and their licenses |

The opening film starts on demand. The 3D module and scene only load on entering the garden. Without WebGL, the three garden settings still work as illustrated scenes. Reduced-motion settings suspend the decorative background motion, transitions, and confetti. Narration has seekable transcripts, and the garden has keyboard camera controls and an alternate control for each collectible.

## Credits

The lesson references John 13:1–15 and Luke 23:33–56 and 24:1–8. The passage in the Scripture activity is an original paraphrase. The illustrations were generated with the built-in image generation tool and edited into cinematic motion plates. The narration was generated with the Heart voice in [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M). The ambient soundscape and film score were synthesized for this project. The Three.js and font licenses are included alongside those files.

### Illustration prompts

- Chapter plates. Generate a wide cinematic 3:2 contact sheet for a premium immersive Paschal Mystery Holy Week web experience. Exactly four edge-to-edge scenes in a clean equal 2 by 2 grid, no borders, no gutters, each panel composing its own distinct wide horizontal movie still. Top left: candlelit rough sandstone upper room in first century Jerusalem with empty long wooden table, rough linen, a loaf of bread and clay cup at foreground right, warm practical oil lamps. Top right: wide shot of three simple wooden crosses silhouetted on a distant rocky hilltop, no people, foreboding clouds and dusty dim afternoon light. Bottom left: dusk, ancient Judean rocky garden with a round blocking stone set against a low carved tomb entrance, moonlit olive branches and purple blue shadow. Bottom right: sweeping dawn shot inside an olive garden looking toward an immense realistic hewn Jerusalem hillside tomb with its open black doorway and a large rolled stone to one side, the tomb is to the RIGHT of frame while the LEFT third is dark olive foliage, shafts of gold breaking in from top right, volumetric fog and lush wild grass, gorgeous atmospheric amber dawn. Filmic, photographic period production design, large-format anamorphic mood, subtle texture, rich dark shadows, controlled ochre gold, restrained blues, elegant, depth with near foreground rocky shapes. No graphics, no lettering, no borders, no human figures, no modern objects.
- Garden poster. Photoreal cinematic 16:9 hero frame for an immersive museum website on Easter dawn, no typography. View from the shadows inside a lush ancient Judean olive garden shortly after sunrise, looking toward a rock-hewn tomb in the RIGHT half. Tomb is part of an immense weathered honey-colored limestone cliff and the open doorway is conspicuously pitch black on the right of center. An upright round stone is rolled aside near it. Dawn light streams diagonally from upper right through olive branches, creating beams in light ground mist and washes of pale gold on layered rock. Leave the LEFT half very dark, almost black with silhouetted hanging olive branches and a dark rock so white typesetting can go over it. Rich cinematic color grade, warm bronze & soft straw, olive black, real feature-film period cinematography, not illustration, fine material detail, soft lens depth, grain, saturated golden light in the distance, medium wide camera with foreground dark shapes and grass, no people, no modern elements, no text, no watermark.
