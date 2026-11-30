export function vegasSource(read){
  return read('vegas/main.js').replace(/^\/\/@(icons|side-work|rhythm|talk|getaway|cards)$/gm,(_,name)=>read(name==='cards'?'vegas/cards.js':`city/${name}.js`));
}
