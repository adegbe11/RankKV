import {build} from 'esbuild'
await build({entryPoints:['edge.mjs'],bundle:true,format:'esm',outfile:'dist/_worker.js',minify:true})
