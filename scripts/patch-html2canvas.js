import fs from 'fs';
import path from 'path';

/**
 * Patches html2canvas to prevent crashing when encountering modern CSS colors (oklch, oklab, color, lch, lab).
 * Instead of throwing "Attempting to parse an unsupported color function", it safely returns transparent
 * or delegates to a safe color parser.
 */
const filesToPatch = [
  'node_modules/html2canvas/dist/html2canvas.js',
  'node_modules/html2canvas/dist/html2canvas.esm.js',
  'node_modules/html2canvas/dist/html2canvas.min.js',
  'node_modules/.vite/deps/html2canvas.js',
  'node_modules/html2canvas/dist/npm/render/Color.js'
];

for (const relPath of filesToPatch) {
  const fullPath = path.resolve(process.cwd(), relPath);
  if (!fs.existsSync(fullPath)) continue;

  try {
    let content = fs.readFileSync(fullPath, 'utf8');
    let modified = false;

    // Replace the throwing unsupported color function error with a safe transparent return
    if (content.includes('Attempting to parse an unsupported color function')) {
      const nextContent = content
        .replace(
          /if\s*\(\s*typeof\s+colorFunction\s*===\s*['"]undefined['"]\s*\)\s*throw\s+new\s+Error\([^;]*Attempting to parse an unsupported color function[^;]*\);/g,
          'if (typeof colorFunction === "undefined") return (typeof COLORS !== "undefined" ? COLORS.TRANSPARENT : 0);'
        )
        .replace(
          /throw\s+new\s+Error\([^;]*Attempting to parse an unsupported color function[^;]*\);/g,
          'return (typeof COLORS !== "undefined" ? COLORS.TRANSPARENT : 0);'
        );

      if (nextContent !== content) {
        content = nextContent;
        modified = true;
      }
    }

    if (modified) {
      fs.writeFileSync(fullPath, content, 'utf8');
      console.log(`[patch-html2canvas] Successfully patched: ${relPath}`);
    }
  } catch (err) {
    console.warn(`[patch-html2canvas] Notice for ${relPath}:`, err.message);
  }
}
