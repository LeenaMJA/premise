import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const bundle=await build({entryPoints:['src/forum-app.tsx'],write:false,outdir:'dist',
  loader:{'.woff2':'dataurl'},bundle:true,minify:true,target:'es2022',define:{'process.env.NODE_ENV':'"production"'}})
const get=ext=>bundle.outputFiles.find(f=>f.path.endsWith(ext)).text
const notices=await Promise.all(['@fontsource-variable/dm-sans','@fontsource-variable/newsreader','lucide-react','react','react-dom','scheduler']
  .map(async name=>name+'\n'+await readFile('node_modules/'+name+'/LICENSE','utf8')))
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Premise · Discussion rooms</title>
<meta name="description" content="Take a position, add a written point and connect ideas across a shared discussion map.">
<meta property="og:title" content="Premise · Discussion rooms">
<meta property="og:description" content="Where do you stand? Join a written debate and see how different ideas connect.">
<meta name="theme-color" content="#fff9f4">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath stroke='%23ba426b' stroke-width='11' stroke-linecap='round' d='M20 6v28M8 13l24 14M8 27l24-14'/%3E%3C/svg%3E">
<style>${get('.css')}</style></head><body><div id="root"></div>
<script>${get('.js').replaceAll(/<\/script/gi,'<\\/script')}</script>
<!-- Third-party notices
${notices.join('\n').replaceAll('-->','-- >')}
--></body></html>`
await mkdir('dist/server',{recursive:true})
await writeFile('dist/rooms.html',html)
await build({entryPoints:['server/worker.ts'],bundle:true,format:'esm',minify:true,target:'es2022',
  outfile:'dist/server/index.js',define:{SITE_HTML:JSON.stringify(html)}})
console.log('Built discussion rooms and Worker')
