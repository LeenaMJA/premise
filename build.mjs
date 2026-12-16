import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createServer } from 'node:http'

const serve = process.argv.includes('--serve')
async function bundle() {
  const { outputFiles } = await build({
    entryPoints: ['src/main.tsx'],
    bundle: true,
    write: false,
    outdir: 'dist',
    loader: { '.woff2': 'dataurl' },
    minify: !serve,
    target: 'es2022',
    define: { 'process.env.NODE_ENV': JSON.stringify(serve ? 'development' : 'production') },
  })
  const get = ext => outputFiles.find(f => f.path.endsWith(ext)).text
  const licenses = await Promise.all(
    ['@fontsource-variable/dm-sans', '@fontsource-variable/newsreader', 'lucide-react', 'react', 'react-dom', 'scheduler']
      .map(async name => name + '\n' + await readFile('node_modules/' + name + '/LICENSE', 'utf8'))
  )
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Premise · Interactive argument maps</title>
<meta name="description" content="Map a debate, change a premise and see which conclusions still have support. Explore the right to appeal an algorithm, public testimony and housing policy.">
<link rel="canonical" href="https://leenamja.github.io/premise/">
<meta property="og:type" content="website">
<meta property="og:title" content="Premise · Interactive argument maps">
<meta property="og:site_name" content="Premise">
<meta property="og:url" content="https://leenamja.github.io/premise/">
<meta property="og:description" content="Should people denied aid by an algorithm have the right to human review? Change an assumption and trace which reasons still hold.">
<meta property="og:image" content="https://leenamja.github.io/premise/preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Premise shows two independent arguments for human review of AI decisions.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#fcf7f3">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath stroke='%23ba426b' stroke-width='11' stroke-linecap='round' d='M20 6v28M8 13l24 14M8 27l24-14'/%3E%3Ccircle fill='%23762c4b' stroke='white' stroke-width='2' cx='20' cy='20' r='4'/%3E%3C/svg%3E">
<style>${get('.css')}</style></head>
<body><div id="root"></div>
<script>${get('.js').replaceAll(/<\/script/gi, '<\\/script')}</script>
<!-- Third-party notices
${licenses.join('\n').replaceAll('-->', '-- >')}
-->
</body></html>`
}

if (serve) {
  const port = Number(process.env.PORT ?? 5173)
  createServer(async (req, res) => {
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) return res.writeHead(404).end()
    try {
      const html = await bundle()
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(html)
    } catch (err) {
      res.writeHead(500, { 'content-type': 'text/plain' }).end(String(err))
    }
  }).listen(port, '127.0.0.1', () => console.log('Premise at http://127.0.0.1:' + port))
} else {
  await mkdir('dist', { recursive: true })
  const html = await bundle()
  await writeFile('dist/index.html', html)
  if (process.argv.includes('--pages')) {
    await mkdir('docs', {recursive:true})
    await writeFile('docs/index.html', html)
  }
  console.log('Built standalone dist/index.html')
}
