// Publica únicamente las páginas y recursos estáticos de Vircoon.
// API, lib, SQL, archivos de entorno y datos locales nunca se copian a dist.
import {mkdir,cp,copyFile,lstat,readdir,readFile,writeFile,realpath,rm} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
const root=await realpath(path.resolve(path.dirname(fileURLToPath(import.meta.url)),".."));
const dist=path.join(root,"dist");
await mkdir(dist,{recursive:true});
if((await lstat(dist)).isSymbolicLink())throw new Error("dist no puede ser un enlace simbólico.");
if((await readdir(dist)).length){
  const marker=await readFile(path.join(dist,".vircoon-build"),"utf8").catch(()=>"");
  if(marker!=="vircoon-generated-dist"||await realpath(dist)!==dist)throw new Error("dist existente no fue generado por Vircoon. Revisa esa carpeta antes de compilar.");
  await rm(dist,{recursive:true});
  await mkdir(dist);
}
await writeFile(path.join(dist,".vircoon-build"),"vircoon-generated-dist");
const dirs=["assets","css","diagnostico-web","images","js","recursos","videos","calculadora"];
const pages=["index.html","servicios.html","proyectos.html","contacto.html"];
function allow(name){return !name.startsWith(".")&&!["node_modules","api","lib","supabase","dist"].includes(name)&&!(/\.(?:sql|env|zip|xlsx|bak)$/i.test(name));}
async function inspect(folder){
  for(const item of await readdir(folder,{withFileTypes:true})){
    if(!allow(item.name))continue;
    if(item.isSymbolicLink())throw new Error("Enlace simbólico no permitido en archivos públicos: "+item.name);
    if(item.isDirectory())await inspect(path.join(folder,item.name));
  }
}
for(const name of dirs){
  const src=path.join(root,name);const info=await lstat(src);
  if(!info.isDirectory()||info.isSymbolicLink())throw new Error("Carpeta no válida: "+name);
  await inspect(src);
  await cp(src,path.join(dist,name),{recursive:true,filter:srcPath=>srcPath===src||allow(path.basename(srcPath))});
}
for(const name of pages)await copyFile(path.join(root,name),path.join(dist,name));
// Canonical routes: the source HTML stays in one place; directory indexes are generated.
for(const [route,source] of Object.entries({servicios:"servicios.html",proyectos:"proyectos.html",contacto:"contacto.html",recursos:"recursos/index_recursos.html"})){
  await mkdir(path.join(dist,route),{recursive:true});
  await copyFile(path.join(root,source),path.join(dist,route,"index.html"));
}
console.log("Sitio estático listo en dist/. La API se despliega por separado desde api/vircoon.mjs.");
