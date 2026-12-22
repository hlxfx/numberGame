const Game=(()=>{
  function bots(seed){
    let x=seed||1
    function random(){
      x^=x<<13
      x^=x>>>17
      x^=x<<5
      return (x>>>0)/4294967296
    }
    return Array.from({length:11},()=>1+Math.floor(12*random()**1.65))
  }
  function settle(picks){
    const counts=Array(13).fill(0)
    for(const n of picks) counts[n]++
    const winner=counts.indexOf(1)
    return {counts,winner,score:n=>n===winner?3:counts[n]===1?1:0}
  }
  function grade(seed,picks){
    return picks.map((n,i)=>settle([...bots(seed+i),n]).score(n)).reduce((a,b)=>a+b,0)
  }
  function pack(data){
    return btoa(JSON.stringify(data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  }
  function unpack(str){
    if(!str||str.length>600) return null
    try{
      const [mode,id,answers]=JSON.parse(atob(str.replaceAll('-','+').replaceAll('_','/')))
      const size={duel:3,pair:5,group:0,reply:1,board:-1}[mode]
      if(!Number.isInteger(id)||id<1||id>4294967295||!Array.isArray(answers))return null
      if(size===-1 ? answers.length<2||answers.length>50 : answers.length!==size)return null
      if(!answers.every(n=>Number.isInteger(n)&&n>=1&&n<=12))return null
      return [mode,id,answers]
    }catch{return null}
  }
  return {bots,settle,grade,pack,unpack}
})()
if(typeof module!=='undefined') module.exports=Game
