# HTML to Figma Converter

A Figma plugin that converts any webpage into a Figma design by fetching the HTML, parsing the structure, and creating corresponding Figma frames, text nodes, and images.

## Features

- Convert any public webpage to Figma designs
- Preserve HTML structure with nested frames
- Extract and apply CSS styles (colors, sizes, padding, etc.)
- Load images from the web
- Clean, organized layer structure
- Auto-layout enabled frames for easy editing

## Installation

### Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build the plugin:**
   ```bash
   npm run build
   ```

3. **Load in Figma:**
   - Open Figma Desktop App
   - Go to `Plugins` → `Development` → `Import plugin from manifest...`
   - Select the `manifest.json` file from this directory

### Using the Plugin

1. **Launch the plugin:**
   - In Figma, go to `Plugins` → `Development` → `HTML to Figma Converter`

2. **Enter a URL:**
   - Type or paste the URL of the webpage you want to convert
   - Example: `https://example.com`

3. **Configure options:**
   - **Include images**: Check to download and embed images from the page
   - **Preserve styles**: Check to apply CSS styles to Figma nodes

4. **Convert:**
   - Click "Convert to Figma"
   - Wait for the conversion to complete
   - The plugin will create a new page with the converted design

## How It Works

1. **Fetching**: Uses Figma's network API to fetch the webpage HTML
2. **Parsing**: Extracts HTML structure, CSS styles, and content
3. **Conversion**: Creates Figma nodes (frames, text, images) matching the HTML structure
4. **Styling**: Applies CSS properties to Figma nodes (colors, sizes, spacing, etc.)
5. **Images**: Downloads and embeds images as Figma image fills

## Supported Features

### HTML Elements
- Containers: `<div>`, `<section>`, `<article>`, `<main>`, `<header>`, `<footer>`, `<nav>`, `<aside>`
- Text elements with content extraction
- Images (`<img>` tags)

### CSS Properties
- `background-color` / `background`
- `color` (for text)
- `width` / `height`
- `padding`
- `border-radius`
- `font-size`
- `font-weight`

### Color Formats
- Hex colors: `#fff`, `#ffffff`
- RGB/RGBA: `rgb(255, 255, 255)`, `rgba(255, 255, 255, 0.5)`
- Named colors: `white`, `black`, `red`, `green`, `blue`, `gray`

## Limitations

- JavaScript-rendered content may not be captured
- Complex layouts might not perfectly match the original
- Some CSS properties are not yet supported
- CORS restrictions may prevent loading some images
- Relative URLs for images are not supported
- Maximum nesting depth is 10 levels

## Development

### File Structure
```
HTML2Figma/
├── manifest.json       # Plugin configuration
├── package.json        # Dependencies and scripts
├── tsconfig.json       # TypeScript configuration
├── code.ts            # Main plugin logic (TypeScript)
├── ui.html            # Plugin user interface
└── README.md          # Documentation
```

### Scripts
- `npm run build` - Compile TypeScript to JavaScript
- `npm run watch` - Watch mode for development

### Extending the Plugin

To add support for more HTML elements or CSS properties:

1. **HTML Elements**: Modify the `parseHTML()` function in `code.ts`
2. **CSS Properties**: Update `applyStylesToFrame()` or `applyStylesToText()` functions
3. **Node Types**: Add new creation functions following the pattern of `createFrameNode()`

## Troubleshooting

### "Failed to fetch webpage"
- Check that the URL is publicly accessible
- Ensure the website allows cross-origin requests
- Try with `https://` instead of `http://`

### "Conversion failed"
- Some websites may have complex structures that cause parsing errors
- Try a simpler webpage first
- Check the browser console for detailed error messages

### Images not loading
- CORS restrictions may prevent loading images from some domains
- Try unchecking "Include images" and add images manually later
- Only absolute URLs are supported for images

## Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

## License

MIT
