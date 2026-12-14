import {readFileSync,writeFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=file=>readFileSync(file,'utf8')
const temp=mkdtempSync(join(tmpdir(),'aurum-'))
const js=join(temp,'bundle.js')
const esbuild=process.env.ESBUILD_BINARY_PATH||resolve(process.platform==='win32'?'node_modules/@esbuild/win32-'+process.arch+'/esbuild.exe':'node_modules/.bin/esbuild')
try{
  execFileSync(esbuild,['src/ui.js','--bundle','--minify','--outfile='+js,'--legal-comments=inline','--charset=utf8'])
  const html=read('src/ui.html').replace('/*CSS*/',()=>read('src/ui.css'))
  const script='<script>/*!\n'+read('THREE-LICENSE.txt')+'\n*/\n'+read(js).replace(/<\/script/gi,'<\\/script')+'</script>'
  writeFileSync('index.html',html.replace('<!--JS-->',()=>script))
} finally {
  try{unlinkSync(js)}catch(e){if(e.code!=='ENOENT')throw e}
  rmdirSync(temp)
}

