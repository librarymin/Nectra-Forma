'use strict';
// Curated, independently designed art direction presets, not copies of external artwork.
const artTemplates={
  frostlight:{label:'Frostlight',ratio:'4:5',style:'edition',background:'studio',palette:{bg:'#edf5fa',colors:['#263f58','#94d2e8','#c4c8eb','#b2ddd9']},items:[
  ['opalveil',-.015,.05,1.20,.24,{rotation:-28,flow:.38,mask:{kind:'radial',size:.43,feather:.30}}],['aeroglass',.025,.065,.95,1,{lighting:'daylight',rotation:-19,motionStyle:'cinematic',motionDepth:.65,flow:.65,layerShadow:.23}]],fx:[['grain',.10]],font:.92},
  roseveil:{label:'Rose Veil',ratio:'4:5',style:'edition',background:'studio',palette:{bg:'#fff5f4',colors:['#573d54','#deb6c5','#d1c5ed','#e7c3b7']},items:[
  ['aeolian',.0,.075,1.18,.19,{rotation:21,flow:.38,stroke:.6}],['satinloop',.02,.005,1.02,1,{lighting:'pearl',rotation:30,motionStyle:'ripple',motionDepth:.6,flow:.62,layerShadow:.18}]],fx:[['grain',.09]],font:.92},
  quiettide:{label:'Quiet Tide',ratio:'4:5',style:'edition',background:'studio',palette:{bg:'#eef8f4',colors:['#315b5b','#a6d8cb','#b8d0e7','#d7e5c4']},items:[
  ['aeolian',0,.075,1.15,.12,{rotation:-18,mask:{kind:'radial',size:.38,feather:.28}}],['opalveil',-.02,.075,.91,1,{lighting:'daylight',rotation:12,motionStyle:'drift',motionDepth:.48,flow:.50,layerShadow:.20}]],fx:[],font:.92},
  afterdark:{label:'After Dark',ratio:'4:5',style:'edition',background:'studio',palette:{bg:'#131925',colors:['#e2e8f7','#5c719b','#88729c','#739bac']},items:[
  ['murmur',.01,.06,1.20,.20,{rotation:-27,flow:.35,mask:{kind:'radial',size:.46,feather:.25}}],['mercuryfold',.01,.06,.94,1,{lighting:'noir',rotation:18,motionStyle:'cinematic',motionDepth:.7,flow:.64,layerShadow:.15}]],fx:[],font:.92},
 breeze:{label:'Azure Studies',ratio:'4:5',style:'editorial',palette:{bg:'#f7faff',colors:['#245072','#719ec4','#aaa4cb','#69a79e']},items:[['aeolian',0,.04,.89,1],['murmur',.10,.15,.38,.46]],fx:[['grain',.42]],font:.78},
 pigment:{label:'Pigment Journal',ratio:'4:5',style:'editorial',palette:{bg:'#faf6ee',colors:['#844e66','#d29a91','#847eab','#b5a47c']},items:[['lacuna',-.015,.04,.88,1],['paperfold',.16,.12,.65,.37]],fx:[['grain',.55]],font:.72},
 silver:{label:'Silver Current',ratio:'9:16',style:'minimal',palette:{bg:'#f1f4f7',colors:['#273649','#78899c','#b0afc3','#899eaa']},items:[['foldlight',0,-.04,.90,1],['aeolian',-.025,.17,.75,.63]],fx:[['chromatic',.13],['grain',.25]],font:.85},
 nocturne:{label:'Nocturne',ratio:'1:1',style:'minimal',palette:{bg:'#181c28',colors:['#a9d4ec','#83a1c9','#e7c4e0','#a6cabe']},items:[['murmur',0,-.07,1.3,1],['paperfold',0,-.07,.90,.38]],fx:[['bloom',.37,'energy',.24],['grain',.18]],font:.80},
 archive:{label:'Edition / No. 01',ratio:'4:5',style:'editorial',palette:{bg:'#f8f5ee',colors:['#283239','#9c6751','#9c9b8b','#6c8b83']},items:[['printscore',0,.05,1.13,1],['paperfold',0,.21,.31,.45]],fx:[['grain',.47]],font:.68},
 porcelain:{label:'Porcelain Lines',ratio:'9:16',style:'minimal',palette:{bg:'#f7f7fb',colors:['#335b7d','#8cbbe0','#b9a7d7','#a5c6be']},items:[['paperfold',0,-.10,1.12,1],['aeolian',0,.16,.78,.66]],fx:[['grain',.22]],font:.80},
 mineralstudy:{label:'Mineral Studies',ratio:'4:5',style:'minimal',palette:{bg:'#f4f8fa',colors:['#244966','#81b6ce','#a2c9cf','#b8b2d0']},items:[['mineral',0,-.06,1.02,1],['streamweave',0,.05,.92,.26]],fx:[['paper',.22]],font:.76},
 inkstudy:{label:'Ink on Porcelain',ratio:'4:5',style:'editorial',palette:{bg:'#faf5f1',colors:['#61485f','#c58b9e','#bfb6da','#d6ab91']},items:[['inkdiffuse',0,-.045,1.04,1],['fluxbirds',.04,.08,.72,.19]],fx:[['grain',.26]],font:.76},
 cellstudy:{label:'Botanical Drift',ratio:'9:16',style:'minimal',palette:{bg:'#1a2934',colors:['#8db9d0','#b0d8c4','#d8b9de','#96b9b8']},items:[['cellular',0,-.065,.96,1],['streamweave',0,.10,.72,.30]],fx:[['halation',.16]],font:.80},
 dyeprint:{label:'Dye & Air',ratio:'4:5',style:'editorial',palette:{bg:'#f9f7fc',colors:['#657db1','#a5c7dd','#d8a6c8','#b5ceb8']},items:[['dyeplume',0,-.04,.9,1],['fluxbirds',0,.07,.87,.24]],fx:[['paper',.25]],font:.75},
 glassobject:{label:'Glass / Azure',ratio:'4:5',style:'editorial',palette:{bg:'#f4f8fc',colors:['#28537d','#79bddc','#b8aee0','#9ad4cb']},items:[['aeroglass',0,-.065,1.02,1]],fx:[],font:.76},
 porcelainobject:{label:'Porcelain / Ivory',ratio:'4:5',style:'editorial',palette:{bg:'#f9f6ef',colors:['#675360','#c7afa0','#d3b6be','#b8b5aa']},items:[['porcelainbloom',0,-.05,1.05,1]],fx:[],font:.76},
 satinobject:{label:'Satin / Lilac',ratio:'4:5',style:'editorial',palette:{bg:'#f9f7fc',colors:['#534c95','#b5b9e6','#d2abcd','#adc7de']},items:[['satinloop',0,-.05,1.02,1]],fx:[],font:.76},
 opalobject:{label:'Opal / Mist',ratio:'1:1',style:'minimal',palette:{bg:'#edf6f6',colors:['#346a86','#9dc9dd','#e1bcd7','#b0d8c3']},items:[['opalveil',0,-.055,1.02,1]],fx:[],font:.75},
 metalobject:{label:'Mercury / Night',ratio:'4:5',style:'minimal',palette:{bg:'#182230',colors:['#2d5381','#8ea4ce','#b0a7da','#83b3c6']},items:[['mercuryfold',0,-.05,1.04,1]],fx:[],font:.76},
 azureorbit:{label:'Azure / Orbit',ratio:'4:5',style:'editorial',palette:{bg:'#f5f9fd',colors:['#244d78','#79b6e1','#b8aee4','#9fd9d0']},items:[
 ['streamweave',0,.05,1.12,.32,{layerPalette:1,mask:{kind:'radial',size:.47,feather:.18}}],
 ['fluxbirds',0,.01,1.10,.45,{layerPalette:0,mask:{kind:'ring',size:.42,feather:.12}}],
 ['aeroglass',0,.015,.78,1,{motionStyle:'elastic',motionDepth:.92,layerShadow:.36}]],fx:[],font:.77},
 lilacreverie:{label:'Lilac / Reverie',ratio:'4:5',style:'editorial',palette:{bg:'#fbf7fd',colors:['#61519d','#b2a0df','#e7b2d4','#b5c8ec']},items:[
 ['aeolian',-.025,.01,1.06,.22,{layerPalette:2,rotation:-15,mask:{kind:'radial',size:.46,feather:.17}}],
 ['satinloop',-.07,-.025,.72,1,{motionStyle:'ripple',rotation:-13,layerShadow:.24}],
 ['opalveil',.175,.21,.30,.95,{layerPalette:1,motionStyle:'cinematic',layerShadow:.22}]],fx:[],font:.77},
 nightmercury:{label:'Mercury / Nocturne',ratio:'9:16',style:'minimal',palette:{bg:'#141e32',colors:['#bad8f9','#94a6e3','#c9b9f1','#70c3c8']},items:[
 ['murmur',0,-.08,1.18,.48,{layerPalette:9,mask:{kind:'radial',size:.50,feather:.18}}],
 ['tidal',0,-.02,1.3,.20,{layerPalette:12,mask:{kind:'linear',angle:90,size:.64,feather:.26},blend:'screen'}],
 ['mercuryfold',0,-.075,.92,1,{layerPalette:8,motionStyle:'elastic',motionDepth:1.1}],
 ['fluxbirds',0,-.08,1.08,.26,{layerPalette:12,mask:{kind:'ring',size:.38,feather:.13},blend:'screen'}]],fx:[],font:.78},
 porcelainimprint:{label:'Porcelain / Imprint',ratio:'1:1',style:'minimal',palette:{bg:'#fbf7ef',colors:['#755c66','#bd9e90','#d4b5c7','#a9bdb6']},items:[
 ['foldlight',0,-.04,1.13,.23,{layerPalette:14,rotation:27,mask:{kind:'radial',size:.48,feather:.20}}],
 ['porcelainbloom',0,-.055,.80,1,{motionStyle:'drift',layerShadow:.33}],
 ['fluxbirds',0,-.055,.88,.24,{layerPalette:4,mask:{kind:'previous'},blend:'multiply'}]],fx:[],font:.76},
 bluehour:{label:'Blue Hour',ratio:'4:5',style:'edition',background:'mist',palette:{bg:'#f4f9ff',colors:['#29496b','#82bde6','#c2b3e7','#8cced5']},items:[
 ['streamweave',-.02,.10,1.20,.30,{layerPalette:1,rotation:-18,mask:{kind:'radial',size:.48,feather:.26}}],
 ['aeroglass',.03,.10,.97,1,{rotation:-18,motionStyle:'elastic',layerShadow:.22}],['fluxbirds',.02,.08,1.20,.24,{mask:{kind:'ring',size:.36,feather:.22}}]],fx:[],font:1},
 papermoon:{label:'Paper Moon',ratio:'1:1',style:'coverline',background:'paper',palette:{bg:'#fcf7ed',colors:['#6d5147','#ba9c83','#e2c1b6','#a6b4aa']},items:[
 ['foldlight',-.06,-.15,1.13,.25,{rotation:26,mask:{kind:'radial',size:.47,feather:.22}}],
 ['porcelainbloom',.08,-.14,.90,1,{motionStyle:'drift',rotation:24,layerShadow:.27}]],fx:[['grain',.14]],font:1},
 mistral:{label:'Mistral',ratio:'4:5',style:'edition',background:'halo',palette:{bg:'#eef8f5',colors:['#265d60','#9bcfca','#b6c6e9','#cbdfb7']},items:[
 ['aeolian',0,.04,1.27,.32,{rotation:24,mask:{kind:'radial',size:.50,feather:.24}}],
 ['opalveil',-.04,.10,.96,1,{motionStyle:'cinematic',rotation:16,layerShadow:.19}]],fx:[],font:1},
 afterimage:{label:'Afterimage',ratio:'1:1',style:'coverline',background:'paper',palette:{bg:'#f9f1ef',colors:['#643950','#b16f8b','#c6a9d7','#e8b192']},items:[
 ['inkdiffuse',-.09,-.12,1.18,1,{rotation:-25,mask:{kind:'radial',size:.49,feather:.20}}],
 ['streamweave',.06,-.13,1.13,.32,{rotation:33,layerPalette:4,mask:{kind:'radial',size:.41,feather:.23},blend:'multiply'}]],fx:[['grain',.16]],font:.98},
 lumen:{label:'Lumen',ratio:'9:16',style:'reeltype',background:'halo',palette:{bg:'#141a2c',colors:['#e9ddff','#9b91e1','#bd99de','#87b7e0']},items:[
 ['murmur',0,-.12,1.26,.33,{mask:{kind:'radial',size:.5,feather:.24},blend:'screen'}],
 ['satinloop',0,-.12,1.08,1,{motionStyle:'ripple',rotation:-20}],['fluxbirds',0,-.12,1.24,.33,{mask:{kind:'ring',size:.42,feather:.20},blend:'screen'}]],fx:[['halation',.12]],font:1.15},
 daybreak:{label:'Daybreak',ratio:'9:16',style:'reeltype',background:'mist',palette:{bg:'#fff2f1',colors:['#794967','#e6a5bc','#acbaf0','#e8c6a5']},items:[
 ['dyeplume',-.03,-.12,1.24,.55,{rotation:-8,mask:{kind:'radial',size:.5,feather:.25}}],
 ['aeroglass',.01,-.12,.95,1,{rotation:24,motionStyle:'elastic',motionDepth:1.1,layerShadow:.18}]],fx:[],font:1.12}

};
function applyArtTemplate(id){
 const a=artTemplates[id];if(!a)return false;
 layers=a.items.map(([look,x,y,scale,opacity,opts={}])=>({...layerDefaults(look),x,y,scale,opacity,...opts,mask:{...maskDefaults(),...opts.mask}}));
 const materialDirection={glassobject:'elastic',porcelainobject:'drift',satinobject:'ripple',opalobject:'cinematic',metalobject:'elastic'}[id];
 if(materialDirection)for(const l of layers)if(materialLooks.includes(l.look))l.motionStyle=materialDirection;
 selectedLayer=layers.length-1;chainTarget='master';masterChain=a.fx.map(([type,amount,mod,depth])=>makeEffect(type,amount,mod||'none',depth||0));effects=fxDefaults();setFxUI();
 customPalette={name:a.label,bg:a.palette.bg,colors:a.palette.colors.slice()};palette=-1;prefsSet('custom',customPalette);updatePalette();
 $('ratio').value=a.ratio;$('typography').value=a.style;$('backgroundStyle').value=a.background||'flat';$('posterBorder').checked=false;$('fontSize').value=a.font;$('fontSizeVal').textContent=Math.round(a.font*100)+'%';
 $('labels').checked=true;$('showSubtitle').checked=true;$('showBpm').checked=false;$('showKey').checked=false;$('showDuration').checked=false;$('transparent').checked=false;
 autoScenes=false;$('autoScene').checked=false;$('template').value=id;resize();showGroup(modes.find(m=>m[0]===layers[selectedLayer].look)[3]);refreshLayers();return true;
}
