// Main plugin code
figma.showUI(__html__, { width: 400, height: 500 });

interface ConversionOptions {
  includeImages: boolean;
  preserveTextStyles: boolean;
  convertToAutoLayout: boolean;
}

interface HTMLNode {
  tagName: string;
  textContent: string;
  styles: Record<string, string>;
  children: HTMLNode[];
  attributes: Record<string, string>;
}

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'convert') {
    try {
      await convertWebpageToFigma(msg.url, msg.options);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      figma.ui.postMessage({
        type: 'conversion-status',
        message: `Error: ${errorMessage}`,
        status: 'error'
      });
    }
  }
};

async function convertWebpageToFigma(url: string, options: ConversionOptions) {
  figma.ui.postMessage({
    type: 'conversion-status',
    message: 'Fetching webpage HTML...',
    status: 'info'
  });

  try {
    // Fetch the HTML content
    const htmlContent = await fetchHTML(url);

    figma.ui.postMessage({
      type: 'conversion-status',
      message: 'Parsing HTML structure...',
      status: 'info'
    });

    // Parse the HTML
    const parsedHTML = parseHTML(htmlContent);

    figma.ui.postMessage({
      type: 'conversion-status',
      message: 'Converting to Figma nodes...',
      status: 'info'
    });

    // Create Figma nodes
    const frame = figma.createFrame();
    frame.name = `Imported from ${url}`;
    frame.layoutMode = options.convertToAutoLayout ? 'VERTICAL' : 'NONE';
    frame.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];

    await convertHTMLToFigmaNodes(parsedHTML, frame, options);

    // Resize frame to fit content
    frame.resize(
      Math.max(frame.width, 1200),
      Math.max(frame.height, 800)
    );

    // Select and zoom to the frame
    figma.currentPage.selection = [frame];
    figma.viewport.scrollAndZoomIntoView([frame]);

    figma.ui.postMessage({
      type: 'conversion-status',
      message: 'Conversion complete!',
      status: 'success'
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Conversion failed: ${errorMessage}`);
  }
}

async function fetchHTML(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.text();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to fetch URL: ${errorMessage}`);
  }
}

function parseHTML(html: string): HTMLNode {
  // Create a temporary DOM parser using DOMParser-like approach
  // Since we're in Figma plugin context, we'll parse HTML string manually

  // Remove script and style tags
  html = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  html = html.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');

  // Find body content
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const bodyHTML = bodyMatch ? bodyMatch[1] : html;

  return {
    tagName: 'body',
    textContent: '',
    styles: {},
    children: parseHTMLString(bodyHTML),
    attributes: {}
  };
}

function parseHTMLString(html: string): HTMLNode[] {
  const nodes: HTMLNode[] = [];
  const tagRegex = /<(\w+)([^>]*)>([\s\S]*?)<\/\1>|<(\w+)([^>]*)\/>/g;

  let match;
  while ((match = tagRegex.exec(html)) !== null) {
    const tagName = match[1] || match[4];
    const attributesStr = match[2] || match[5] || '';
    const content = match[3] || '';

    const attributes = parseAttributes(attributesStr);
    const styles = parseStyleAttribute(attributes.style || '');

    // Extract text content
    const textContent = content.replace(/<[^>]+>/g, '').trim();

    nodes.push({
      tagName: tagName.toLowerCase(),
      textContent,
      styles,
      children: content ? parseHTMLString(content) : [],
      attributes
    });
  }

  return nodes;
}

function parseAttributes(attrStr: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  const attrRegex = /(\w+)=["']([^"']*)["']/g;

  let match;
  while ((match = attrRegex.exec(attrStr)) !== null) {
    attributes[match[1]] = match[2];
  }

  return attributes;
}

function parseStyleAttribute(styleStr: string): Record<string, string> {
  const styles: Record<string, string> = {};

  if (!styleStr) return styles;

  const declarations = styleStr.split(';');
  for (const declaration of declarations) {
    const [property, value] = declaration.split(':').map(s => s.trim());
    if (property && value) {
      styles[property] = value;
    }
  }

  return styles;
}

async function convertHTMLToFigmaNodes(
  htmlNode: HTMLNode,
  parentNode: FrameNode | GroupNode | ComponentNode,
  options: ConversionOptions
): Promise<void> {
  for (const child of htmlNode.children) {
    await processHTMLNode(child, parentNode, options);
  }
}

async function processHTMLNode(
  htmlNode: HTMLNode,
  parentNode: FrameNode | GroupNode | ComponentNode,
  options: ConversionOptions
): Promise<void> {
  const tagName = htmlNode.tagName;

  // Skip certain elements
  if (['script', 'style', 'meta', 'link', 'noscript'].includes(tagName)) {
    return;
  }

  // Handle different HTML elements
  if (tagName === 'img' && options.includeImages) {
    await createImageNode(htmlNode, parentNode);
  } else if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'a', 'label'].includes(tagName)) {
    if (htmlNode.textContent) {
      createTextNode(htmlNode, parentNode, options);
    }
  } else if (['div', 'section', 'article', 'header', 'footer', 'nav', 'main', 'aside'].includes(tagName)) {
    const frame = createFrameNode(htmlNode, parentNode, options);
    if (frame) {
      await convertHTMLToFigmaNodes(htmlNode, frame, options);
    }
  } else if (tagName === 'button' || tagName === 'input') {
    createButtonOrInputNode(htmlNode, parentNode, options);
  } else {
    // For other elements, create a frame and process children
    if (htmlNode.children.length > 0) {
      const frame = createFrameNode(htmlNode, parentNode, options);
      if (frame) {
        await convertHTMLToFigmaNodes(htmlNode, frame, options);
      }
    } else if (htmlNode.textContent) {
      createTextNode(htmlNode, parentNode, options);
    }
  }
}

function createFrameNode(
  htmlNode: HTMLNode,
  parentNode: FrameNode | GroupNode | ComponentNode,
  options: ConversionOptions
): FrameNode | null {
  const frame = figma.createFrame();
  frame.name = htmlNode.tagName;

  // Apply styles
  applyStyles(frame, htmlNode.styles, options);

  // Set layout mode if auto layout is enabled
  if (options.convertToAutoLayout) {
    frame.layoutMode = 'VERTICAL';
    frame.primaryAxisSizingMode = 'AUTO';
    frame.counterAxisSizingMode = 'AUTO';
    frame.paddingLeft = 8;
    frame.paddingRight = 8;
    frame.paddingTop = 8;
    frame.paddingBottom = 8;
    frame.itemSpacing = 8;
  } else {
    frame.resize(300, 100);
  }

  parentNode.appendChild(frame);
  return frame;
}

function createTextNode(
  htmlNode: HTMLNode,
  parentNode: FrameNode | GroupNode | ComponentNode,
  options: ConversionOptions
): TextNode | null {
  if (!htmlNode.textContent || !htmlNode.textContent.trim()) {
    return null;
  }

  const textNode = figma.createText();
  textNode.characters = htmlNode.textContent;
  textNode.name = `${htmlNode.tagName} text`;

  // Apply text styles
  if (options.preserveTextStyles) {
    applyTextStyles(textNode, htmlNode, options);
  }

  parentNode.appendChild(textNode);
  return textNode;
}

async function createImageNode(
  htmlNode: HTMLNode,
  parentNode: FrameNode | GroupNode | ComponentNode
): Promise<RectangleNode | null> {
  const src = htmlNode.attributes.src;
  if (!src) return null;

  const rectangle = figma.createRectangle();
  rectangle.name = 'image';
  rectangle.resize(200, 200);
  rectangle.fills = [{ type: 'SOLID', color: { r: 0.9, g: 0.9, b: 0.9 } }];

  try {
    // Try to load the image
    const imageUrl = src.startsWith('http') ? src : `${htmlNode.attributes['data-base-url'] || ''}${src}`;
    const image = await figma.createImageAsync(imageUrl);
    rectangle.fills = [{ type: 'IMAGE', scaleMode: 'FIT', imageHash: image.hash }];
  } catch (error) {
    // If image loading fails, leave as placeholder
    console.warn(`Failed to load image: ${src}`);
  }

  parentNode.appendChild(rectangle);
  return rectangle;
}

function createButtonOrInputNode(
  htmlNode: HTMLNode,
  parentNode: FrameNode | GroupNode | ComponentNode,
  options: ConversionOptions
): FrameNode {
  const button = figma.createFrame();
  button.name = htmlNode.tagName;
  button.resize(120, 40);
  button.cornerRadius = 4;
  button.fills = [{ type: 'SOLID', color: { r: 0.1, g: 0.63, b: 0.98 } }];

  // Add text
  const text = figma.createText();
  text.characters = htmlNode.textContent || htmlNode.attributes.value || htmlNode.tagName.toUpperCase();
  text.fontSize = 14;
  text.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
  text.x = 16;
  text.y = 12;

  button.appendChild(text);
  parentNode.appendChild(button);

  return button;
}

function applyStyles(
  node: FrameNode | RectangleNode,
  styles: Record<string, string>,
  options: ConversionOptions
): void {
  // Background color
  if (styles['background-color'] || styles.backgroundColor) {
    const color = styles['background-color'] || styles.backgroundColor;
    const rgb = parseColor(color);
    if (rgb) {
      node.fills = [{ type: 'SOLID', color: rgb }];
    }
  }

  // Width and height
  if (styles.width && styles.height) {
    const width = parseSize(styles.width);
    const height = parseSize(styles.height);
    if (width && height) {
      node.resize(width, height);
    }
  }

  // Border radius
  if (styles['border-radius'] || styles.borderRadius) {
    const radius = parseSize(styles['border-radius'] || styles.borderRadius);
    if (radius !== null && 'cornerRadius' in node) {
      node.cornerRadius = radius;
    }
  }

  // Border
  if (styles.border || styles['border-width']) {
    const borderColor = parseColor(styles['border-color'] || styles.borderColor || '#000000');
    const borderWidth = parseSize(styles['border-width'] || styles.borderWidth || '1px') || 1;

    if (borderColor) {
      node.strokes = [{ type: 'SOLID', color: borderColor }];
      node.strokeWeight = borderWidth;
    }
  }

  // Padding (for frames with auto layout)
  if ('layoutMode' in node && node.layoutMode !== 'NONE') {
    const padding = parseSize(styles.padding) || 0;
    const paddingTop = parseSize(styles['padding-top'] || styles.paddingTop) || padding;
    const paddingRight = parseSize(styles['padding-right'] || styles.paddingRight) || padding;
    const paddingBottom = parseSize(styles['padding-bottom'] || styles.paddingBottom) || padding;
    const paddingLeft = parseSize(styles['padding-left'] || styles.paddingLeft) || padding;

    node.paddingTop = paddingTop;
    node.paddingRight = paddingRight;
    node.paddingBottom = paddingBottom;
    node.paddingLeft = paddingLeft;
  }
}

function applyTextStyles(
  textNode: TextNode,
  htmlNode: HTMLNode,
  options: ConversionOptions
): void {
  const styles = htmlNode.styles;

  // Font size
  if (styles['font-size'] || styles.fontSize) {
    const fontSize = parseSize(styles['font-size'] || styles.fontSize);
    if (fontSize) {
      textNode.fontSize = fontSize;
    }
  } else {
    // Default sizes based on tag
    const tagSizes: Record<string, number> = {
      h1: 32,
      h2: 24,
      h3: 20,
      h4: 18,
      h5: 16,
      h6: 14,
      p: 14,
      span: 14
    };
    textNode.fontSize = tagSizes[htmlNode.tagName] || 14;
  }

  // Font weight
  if (styles['font-weight'] || styles.fontWeight) {
    const weight = styles['font-weight'] || styles.fontWeight;
    if (weight === 'bold' || parseInt(weight) >= 700) {
      // Note: Actual font weight setting requires loading fonts
      // textNode.fontWeight = 700;
    }
  }

  // Text color
  if (styles.color) {
    const color = parseColor(styles.color);
    if (color) {
      textNode.fills = [{ type: 'SOLID', color }];
    }
  }

  // Text alignment
  if (styles['text-align'] || styles.textAlign) {
    const align = styles['text-align'] || styles.textAlign;
    if (align === 'center') {
      textNode.textAlignHorizontal = 'CENTER';
    } else if (align === 'right') {
      textNode.textAlignHorizontal = 'RIGHT';
    } else {
      textNode.textAlignHorizontal = 'LEFT';
    }
  }
}

function parseColor(colorStr: string): RGB | null {
  if (!colorStr) return null;

  // Remove whitespace
  colorStr = colorStr.trim();

  // Hex color
  if (colorStr.startsWith('#')) {
    const hex = colorStr.substring(1);
    let r, g, b;

    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length === 6) {
      r = parseInt(hex.substring(0, 2), 16);
      g = parseInt(hex.substring(2, 4), 16);
      b = parseInt(hex.substring(4, 6), 16);
    } else {
      return null;
    }

    return { r: r / 255, g: g / 255, b: b / 255 };
  }

  // RGB/RGBA color
  const rgbMatch = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    return {
      r: parseInt(rgbMatch[1]) / 255,
      g: parseInt(rgbMatch[2]) / 255,
      b: parseInt(rgbMatch[3]) / 255
    };
  }

  // Named colors
  const namedColors: Record<string, RGB> = {
    white: { r: 1, g: 1, b: 1 },
    black: { r: 0, g: 0, b: 0 },
    red: { r: 1, g: 0, b: 0 },
    green: { r: 0, g: 1, b: 0 },
    blue: { r: 0, g: 0, b: 1 },
    gray: { r: 0.5, g: 0.5, b: 0.5 },
    grey: { r: 0.5, g: 0.5, b: 0.5 }
  };

  return namedColors[colorStr.toLowerCase()] || null;
}

function parseSize(sizeStr: string): number | null {
  if (!sizeStr) return null;

  // Remove whitespace
  sizeStr = sizeStr.trim();

  // Parse px values
  const pxMatch = sizeStr.match(/^(\d+(?:\.\d+)?)px$/);
  if (pxMatch) {
    return parseFloat(pxMatch[1]);
  }

  // Parse numeric values (assume px)
  const numMatch = sizeStr.match(/^(\d+(?:\.\d+)?)$/);
  if (numMatch) {
    return parseFloat(numMatch[1]);
  }

  // Parse em/rem (assume 16px base)
  const emMatch = sizeStr.match(/^(\d+(?:\.\d+)?)(em|rem)$/);
  if (emMatch) {
    return parseFloat(emMatch[1]) * 16;
  }

  return null;
}
