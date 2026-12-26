import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())walk(p);else if(e.name.endsWith('.b64')){const out=p.slice(0,-4);mkdirSync(dirname(out),{recursive:true});writeFileSync(out,Buffer.from(readFileSync(p,'utf8'),'base64'));console.log(out);}}}
walk(process.cwd());
