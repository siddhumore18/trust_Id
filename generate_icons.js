// Simple script to generate placeholder icons for the extension
// Note: This script won't actually generate valid PNGs, but will create empty files
// You should replace these with proper icon files before publishing

const fs = require('fs');
const path = require('path');

const sizes = [16, 32, 48, 128];

// Create icons directory if it doesn't exist
if (!fs.existsSync('icons')) {
  fs.mkdirSync('icons');
}

// Create empty icon files for each size
sizes.forEach(size => {
  const filePath = `icons/icon${size}.png`;
  fs.writeFileSync(filePath, '');
  console.log(`Created placeholder: ${filePath}`);
  console.log(`WARNING: Please replace ${filePath} with a proper ${size}x${size} PNG icon`);
});

console.log('\nNext steps:');
console.log('1. Create proper icon files for each size (16x16, 32x32, 48x48, 128x128)');
console.log('2. Save them as icon16.png, icon32.png, icon48.png, and icon128.png in the icons/ folder');
console.log('3. Try packaging the extension again');
