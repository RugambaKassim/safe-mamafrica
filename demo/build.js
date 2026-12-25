import {readFile, writeFile} from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const [template, source, app, license] = await Promise.all(
  ['./page.html', '../src/queue.js', './app.js', '../LICENSE'].map(read)
);
await writeFile(new URL('../follow-up.html', import.meta.url),
  template.replace('/* BUNDLE */', () => '/*\n' + license + '*/\n' + source + '\n' + app));
console.log('Open follow-up.html in a browser. It runs locally without a server.');
