// HTML to Figma Converter Plugin
// This plugin converts webpages into Figma designs

// Types for HTML parsing
interface ParsedElement {
  tag: string;
  text?: string;
  attributes: Record<string, string>;
  styles: Record<string, string>;
  children: ParsedElement[];
  bounds?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

interface ConversionOptions {
  includeImages: boolean;
  preserveStyles: boolean;
}

// Show the plugin UI
figma.showUI(__html__, {
  width: 400,
  height: 450,
});

// Handle messages from the UI
figma.ui.onmessage = async (msg) => {
  if (msg.type === 'convert') {
    try {
      figma.ui.postMessage({
        type: 'conversion-progress',
        message: 'Fetching webpage...',
      });

      const { url, options } = msg;
      const htmlContent = await fetchWebpage(url);

      figma.ui.postMessage({
        type: 'conversion-progress',
        message: 'Parsing HTML...',
      });

      const parsedData = parseHTML(htmlContent);

      figma.ui.postMessage({
        type: 'conversion-progress',
        message: 'Creating Figma nodes...',
      });

      await createFigmaDesign(parsedData, options, url);

      figma.ui.postMessage({
        type: 'conversion-complete',
      });

      figma.notify('✅ Webpage converted successfully!');
    } catch (error) {
      console.error('Conversion error:', error);
      figma.ui.postMessage({
        type: 'conversion-error',
        error: error.message || 'Unknown error occurred',
      });
      figma.notify('❌ Conversion failed: ' + error.message, { error: true });
    }
  } else if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};

// Fetch webpage HTML using Figma's network API
async function fetchWebpage(url: string): Promise<string> {
  try {
    // Use Figma's built-in fetch to get the webpage
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch webpage: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();
    return html;
  } catch (error) {
    throw new Error(`Network error: ${error.message}`);
  }
}

// Parse HTML string into a structured format
function parseHTML(html: string): ParsedElement {
  // Remove scripts and styles for cleaner parsing
  html = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

  // Parse the HTML structure
  const root: ParsedElement = {
    tag: 'root',
    attributes: {},
    styles: {},
    children: [],
  };

  // Simple HTML parser (basic implementation)
  const tagRegex = /<([a-z][a-z0-9]*)\b[^>]*>(.*?)<\/\1>/gis;
  const selfClosingRegex = /<([a-z][a-z0-9]*)\b[^>]*\/>/gi;
  const attributeRegex = /(\w+)=["']([^"']*)["']/g;
  const styleRegex = /style=["']([^"']*)["']/i;

  // Extract body content
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const content = bodyMatch ? bodyMatch[1] : html;

  // Parse main containers
  const containerTags = ['div', 'section', 'article', 'main', 'header', 'footer', 'nav', 'aside'];

  for (const tag of containerTags) {
    const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
    let match;

    while ((match = regex.exec(content)) !== null) {
      const element = parseElement(match[0], tag);
      if (element) {
        root.children.push(element);
      }
    }
  }

  // If no containers found, parse any visible elements
  if (root.children.length === 0) {
    const simpleElement: ParsedElement = {
      tag: 'div',
      text: content.replace(/<[^>]*>/g, '').substring(0, 1000),
      attributes: {},
      styles: {},
      children: [],
    };
    root.children.push(simpleElement);
  }

  return root;
}

// Parse a single HTML element
function parseElement(htmlString: string, tagName: string): ParsedElement | null {
  const element: ParsedElement = {
    tag: tagName,
    attributes: {},
    styles: {},
    children: [],
  };

  // Extract attributes
  const attributeRegex = /(\w+)=["']([^"']*)["']/g;
  let attrMatch;
  while ((attrMatch = attributeRegex.exec(htmlString)) !== null) {
    element.attributes[attrMatch[1]] = attrMatch[2];
  }

  // Extract inline styles
  const styleMatch = htmlString.match(/style=["']([^"']*)["']/i);
  if (styleMatch) {
    const styleString = styleMatch[1];
    const stylePairs = styleString.split(';');
    for (const pair of stylePairs) {
      const [key, value] = pair.split(':').map(s => s.trim());
      if (key && value) {
        element.styles[key] = value;
      }
    }
  }

  // Extract text content (simplified)
  const textMatch = htmlString.match(/>([^<]+)</);
  if (textMatch && textMatch[1].trim()) {
    element.text = textMatch[1].trim();
  }

  // Extract image source
  if (tagName === 'img') {
    const srcMatch = htmlString.match(/src=["']([^"']*)["']/i);
    if (srcMatch) {
      element.attributes['src'] = srcMatch[1];
    }
  }

  return element;
}

// Create Figma design from parsed HTML
async function createFigmaDesign(
  parsedData: ParsedElement,
  options: ConversionOptions,
  sourceUrl: string
) {
  // Create a new page for the converted design
  const page = figma.createPage();
  page.name = `Converted: ${new URL(sourceUrl).hostname}`;
  figma.currentPage = page;

  // Create main frame
  const mainFrame = figma.createFrame();
  mainFrame.name = 'Webpage';
  mainFrame.resize(1440, 900);
  mainFrame.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
  mainFrame.layoutMode = 'VERTICAL';
  mainFrame.primaryAxisSizingMode = 'AUTO';
  mainFrame.counterAxisSizingMode = 'FIXED';
  mainFrame.itemSpacing = 16;
  mainFrame.paddingLeft = 16;
  mainFrame.paddingRight = 16;
  mainFrame.paddingTop = 16;
  mainFrame.paddingBottom = 16;

  let yOffset = 0;

  // Convert each top-level element
  for (const element of parsedData.children) {
    const node = await createNodeFromElement(element, options);
    if (node) {
      mainFrame.appendChild(node);
      yOffset += node.height + 16;
    }
  }

  // Select the main frame
  figma.currentPage.selection = [mainFrame];
  figma.viewport.scrollAndZoomIntoView([mainFrame]);
}

// Create Figma node from parsed element
async function createNodeFromElement(
  element: ParsedElement,
  options: ConversionOptions,
  depth: number = 0
): Promise<SceneNode | null> {
  // Limit depth to prevent infinite recursion
  if (depth > 10) return null;

  try {
    // Handle different element types
    if (element.tag === 'img' && options.includeImages) {
      return await createImageNode(element);
    } else if (element.text && element.text.length > 0) {
      return createTextNode(element, options);
    } else {
      return await createFrameNode(element, options, depth);
    }
  } catch (error) {
    console.error('Error creating node:', error);
    return null;
  }
}

// Create text node
function createTextNode(element: ParsedElement, options: ConversionOptions): TextNode {
  const textNode = figma.createText();
  textNode.characters = element.text || '';
  textNode.fontSize = 14;

  // Apply styles if enabled
  if (options.preserveStyles && element.styles) {
    applyStylesToText(textNode, element.styles);
  }

  // Auto-resize
  textNode.textAutoResize = 'HEIGHT';

  return textNode;
}

// Create frame node for containers
async function createFrameNode(
  element: ParsedElement,
  options: ConversionOptions,
  depth: number
): Promise<FrameNode> {
  const frame = figma.createFrame();
  frame.name = element.tag.toUpperCase();

  // Set default size
  frame.resize(400, 100);

  // Apply background if specified in styles
  if (options.preserveStyles && element.styles) {
    applyStylesToFrame(frame, element.styles);
  } else {
    frame.fills = [];
  }

  // Set layout properties
  frame.layoutMode = 'VERTICAL';
  frame.primaryAxisSizingMode = 'AUTO';
  frame.counterAxisSizingMode = 'FIXED';
  frame.itemSpacing = 8;
  frame.paddingLeft = 8;
  frame.paddingRight = 8;
  frame.paddingTop = 8;
  frame.paddingBottom = 8;

  // Add children
  if (element.children && element.children.length > 0) {
    for (const child of element.children) {
      const childNode = await createNodeFromElement(child, options, depth + 1);
      if (childNode) {
        frame.appendChild(childNode);
      }
    }
  }

  // If frame has text but no children, add a text node
  if (element.text && frame.children.length === 0) {
    const textNode = figma.createText();
    textNode.characters = element.text;
    textNode.fontSize = 14;
    frame.appendChild(textNode);
  }

  return frame;
}

// Create image node
async function createImageNode(element: ParsedElement): Promise<RectangleNode | null> {
  const imageUrl = element.attributes['src'];

  if (!imageUrl) return null;

  try {
    // Make URL absolute if it's relative
    let fullUrl = imageUrl;
    if (!imageUrl.startsWith('http')) {
      return null; // Skip relative URLs for now
    }

    // Fetch image
    const response = await fetch(fullUrl);
    if (!response.ok) return null;

    const imageData = await response.arrayBuffer();
    const imageHash = figma.createImage(new Uint8Array(imageData)).hash;

    // Create rectangle with image fill
    const rect = figma.createRectangle();
    rect.name = 'Image';
    rect.resize(300, 200); // Default size

    rect.fills = [
      {
        type: 'IMAGE',
        scaleMode: 'FIT',
        imageHash: imageHash,
      },
    ];

    return rect;
  } catch (error) {
    console.error('Error loading image:', error);
    return null;
  }
}

// Apply CSS styles to text node
function applyStylesToText(textNode: TextNode, styles: Record<string, string>) {
  if (styles['font-size']) {
    const size = parseInt(styles['font-size']);
    if (!isNaN(size)) {
      textNode.fontSize = size;
    }
  }

  if (styles['color']) {
    const color = parseColor(styles['color']);
    if (color) {
      textNode.fills = [{ type: 'SOLID', color }];
    }
  }

  if (styles['font-weight']) {
    const weight = styles['font-weight'];
    if (weight === 'bold' || parseInt(weight) >= 600) {
      // Note: Figma requires loading fonts, which is async
      // For simplicity, we'll skip this in this version
    }
  }
}

// Apply CSS styles to frame
function applyStylesToFrame(frame: FrameNode, styles: Record<string, string>) {
  if (styles['background-color'] || styles['background']) {
    const bgColor = parseColor(styles['background-color'] || styles['background']);
    if (bgColor) {
      frame.fills = [{ type: 'SOLID', color: bgColor }];
    }
  }

  if (styles['width']) {
    const width = parseInt(styles['width']);
    if (!isNaN(width) && width > 0) {
      frame.resize(width, frame.height);
    }
  }

  if (styles['height']) {
    const height = parseInt(styles['height']);
    if (!isNaN(height) && height > 0) {
      frame.resize(frame.width, height);
    }
  }

  if (styles['padding']) {
    const padding = parseInt(styles['padding']);
    if (!isNaN(padding)) {
      frame.paddingLeft = padding;
      frame.paddingRight = padding;
      frame.paddingTop = padding;
      frame.paddingBottom = padding;
    }
  }

  if (styles['border-radius']) {
    const radius = parseInt(styles['border-radius']);
    if (!isNaN(radius)) {
      frame.cornerRadius = radius;
    }
  }
}

// Parse CSS color to Figma RGB
function parseColor(colorString: string): RGB | null {
  if (!colorString) return null;

  // Handle hex colors
  if (colorString.startsWith('#')) {
    const hex = colorString.substring(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16) / 255;
      const g = parseInt(hex[1] + hex[1], 16) / 255;
      const b = parseInt(hex[2] + hex[2], 16) / 255;
      return { r, g, b };
    } else if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16) / 255;
      const g = parseInt(hex.substring(2, 4), 16) / 255;
      const b = parseInt(hex.substring(4, 6), 16) / 255;
      return { r, g, b };
    }
  }

  // Handle rgb/rgba
  const rgbMatch = colorString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    return {
      r: parseInt(rgbMatch[1]) / 255,
      g: parseInt(rgbMatch[2]) / 255,
      b: parseInt(rgbMatch[3]) / 255,
    };
  }

  // Handle named colors (basic set)
  const namedColors: Record<string, RGB> = {
    white: { r: 1, g: 1, b: 1 },
    black: { r: 0, g: 0, b: 0 },
    red: { r: 1, g: 0, b: 0 },
    green: { r: 0, g: 1, b: 0 },
    blue: { r: 0, g: 0, b: 1 },
    gray: { r: 0.5, g: 0.5, b: 0.5 },
    grey: { r: 0.5, g: 0.5, b: 0.5 },
  };

  return namedColors[colorString.toLowerCase()] || null;
}
