// подготовка контуров стран для карты
// Подготовка составных SVG-контуров. Источники описаны в data/world-map-README.md.
import {readFileSync,writeFileSync} from "node:fs";
const filename="data/world-map.json";
const dataset=JSON.parse(readFileSync(filename,"utf8"));
const ru=dataset.features.find(f=>f.key==="Russia");
const ua=dataset.features.find(f=>f.key==="Ukraine");
if(!ru||!ua)throw Error("Missing Ukraine or Russia feature");
const paths=s=>s.match(/M[^M]*?Z/g)||[];
const referencePoint=[(34.2+180)*1000/360,(85-45.3)*500/150];
function contains(part,[x,y]){
 const coords=(part.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
 let inside=false;
 for(let i=0,j=coords.length/2-1;i<coords.length/2;j=i++){
  const xi=coords[2*i],yi=coords[2*i+1],xj=coords[2*j],yj=coords[2*j+1];
  if((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
 }
 return inside;
}
const source=paths(ru.d);
const parts=source.filter(p=>contains(p,referencePoint));
if(parts.length===1){
 if(paths(ua.d).some(p=>contains(p,referencePoint)))throw Error("Crimea already overlaps Ukraine");
 ru.d=source.filter(p=>p!==parts[0]).join("");
 ua.d+=parts[0];
}else if(parts.length===0 && paths(ua.d).filter(p=>contains(p,referencePoint)).length===1){
 console.log("Crimea already mapped to Ukraine; no geometry change");
}else{
 throw Error("Cannot unambiguously locate Crimean peninsula polygon");
}
if(paths(ru.d).some(p=>contains(p,referencePoint))||!paths(ua.d).some(p=>contains(p,referencePoint)))throw Error("Crimea ownership test failed");

// Последний контур принимает события на общей границе. Дублировать путь не нужно.
dataset.features=dataset.features.filter(feature=>feature!==ua);
dataset.features.push(ua);
for(const field of Object.keys(dataset.source)){
 if(field.startsWith('crimea'))delete dataset.source[field];
}
delete dataset.crimea;
dataset.source.processing='Adapted SVG geometry. See data/world-map-README.md for sources and adjustments.';
writeFileSync(filename,JSON.stringify(dataset)+"\n","utf8");
console.log("Проверено контуров",dataset.features.length);
