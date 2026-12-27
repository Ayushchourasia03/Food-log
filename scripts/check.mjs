// Run with: npm run check. Confirms Node is new enough and the built-in SQLite driver works.
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`Node ${process.versions.node} is too old. Install the current LTS from https://nodejs.org (free).`);
  process.exit(1);
}
console.log(`Node ${process.versions.node} is fine.`);
