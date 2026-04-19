import { mkdir, rm, cp } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(process.cwd());
const sourceDir = resolve(root, 'public');
const outputDir = resolve(root, 'dist');

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
await cp(sourceDir, outputDir, { recursive: true });

console.log(`Copied extension files from ${sourceDir} to ${outputDir}`);
