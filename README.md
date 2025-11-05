# HTML2Figma - Webpage to Figma Converter

A Figma plugin that converts any webpage into fully editable Figma designs. Simply paste a URL and transform HTML/CSS into native Figma layers with preserved styling, layouts, and visual hierarchy.

## Features

- **URL-based Import**: Convert any publicly accessible webpage to Figma
- **Style Preservation**: Maintains colors, fonts, spacing, borders, and layouts
- **Auto Layout Support**: Optionally converts layouts to Figma Auto Layout
- **Multiple Element Types**: Handles text, images, divs, buttons, inputs, and more
- **Customizable Options**: Control image imports, text styling, and layout conversion

## Installation

### Method 1: Install from Figma Desktop

1. Open Figma Desktop
2. Go to **Plugins** → **Development** → **Import plugin from manifest**
3. Navigate to this project folder and select `manifest.json`
4. The plugin will appear in your development plugins list

### Method 2: Development Setup

1. Clone this repository:
   ```bash
   git clone <repository-url>
   cd HTML2Figma
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the plugin:
   ```bash
   npm run build
   ```

4. Import into Figma (see Method 1, step 2-4)

## Usage

1. Open a Figma file
2. Run the plugin: **Plugins** → **Development** → **HTML2Figma - Webpage to Figma Converter**
3. Enter the URL of the webpage you want to convert
4. Configure conversion options:
   - **Include images**: Import images from the webpage
   - **Preserve text styles**: Maintain font sizes and colors
   - **Convert to Auto Layout**: Use Figma Auto Layout for frames
5. Click **Convert to Figma**
6. Wait for the conversion to complete

The plugin will create a new frame on your canvas with the converted webpage content.

## How It Works

1. **Fetching**: The plugin fetches the HTML content from the provided URL
2. **Parsing**: HTML is parsed into a structured tree of elements
3. **Style Extraction**: CSS styles are extracted from inline styles and attributes
4. **Conversion**: Each HTML element is mapped to appropriate Figma nodes:
   - `div`, `section`, `article` → Frames
   - `h1-h6`, `p`, `span` → Text nodes
   - `img` → Rectangle with image fill
   - `button`, `input` → Styled frames with text
5. **Styling**: CSS properties are converted to Figma properties:
   - Colors (hex, rgb, rgba, named colors)
   - Sizes (px, em, rem)
   - Borders, border-radius
   - Padding (for Auto Layout)
   - Font sizes and text alignment

## Supported HTML Elements

- Text: `h1`, `h2`, `h3`, `h4`, `h5`, `h6`, `p`, `span`, `a`, `label`
- Containers: `div`, `section`, `article`, `header`, `footer`, `nav`, `main`, `aside`
- Images: `img`
- Interactive: `button`, `input`

## Supported CSS Properties

- **Colors**: `background-color`, `color`, `border-color`
- **Sizing**: `width`, `height`
- **Spacing**: `padding`, `padding-top`, `padding-right`, `padding-bottom`, `padding-left`
- **Borders**: `border`, `border-width`, `border-radius`
- **Typography**: `font-size`, `font-weight`, `text-align`

## Limitations

- Only supports publicly accessible URLs (due to CORS restrictions)
- JavaScript-rendered content may not be captured
- Complex CSS layouts (Grid, Flexbox) are simplified
- Font loading is limited to Figma's available fonts
- Some CSS properties are not supported by Figma API

## Development

### Building

```bash
npm run build
```

This compiles TypeScript to JavaScript and copies the UI HTML to the `dist` folder.

### Watching for Changes

```bash
npm run watch
```

Automatically rebuilds when you make changes to TypeScript files.

### Project Structure

```
HTML2Figma/
├── src/
│   ├── code.ts       # Main plugin logic
│   └── ui.html       # Plugin user interface
├── dist/             # Compiled output
├── manifest.json     # Plugin manifest
├── package.json      # NPM dependencies
├── tsconfig.json     # TypeScript configuration
└── README.md         # This file
```

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

MIT

## Credits

Inspired by Builder.io's Figma to Code plugin and other HTML-to-Figma conversion tools.
