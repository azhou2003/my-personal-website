import sky from './sky.json';

const ships = ['iris', 'kestrel', 'brine', 'barge', 'meridian'];
const [width,height] = sky.size;
const { layers, planets } = sky;
export const skyAssets = [
  ...layers.map(l=>'space/'+l.image),
  ...Object.keys(planets).map(name=>`space/${name}.png`),
  'space/rings-front.png','space/rings-back.png','space/meteor.png','space/spark.png',
  ...ships.map(s=>`ships/${s}.png`),
];
export type Assets = Record<string,HTMLImageElement>;

export function randomSource(seed:number) {
  return ()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
}

const turn = Math.PI*2;

export function pearlOrbit(seconds:number) {
  const phase=seconds*turn/105;
  return {
    x: Math.round(planets.lagoon.x+73*Math.cos(phase)),
    y: Math.round(planets.lagoon.y+25*Math.sin(phase)),
    behind: Math.sin(phase)<0,
  };
}

function planetRenderer(ctx:CanvasRenderingContext2D,images:Assets) {
  // Each strip has 16 columns and 12 rows of longitude steps, with fixed lighting.
  function planet(name:keyof typeof planets,time:number,center:{x:number;y:number}) {
    const sheet=images[`space/${name}.png`];
    const size=sheet.width/16, radius=(size-1)/2;
    const frame=Math.floor((time%planets[name].period)*192/planets[name].period);
    ctx.drawImage(sheet,(frame%16)*size,Math.floor(frame/16)*size,size,size,
      center.x-radius,center.y-radius,size,size);
  }

  // Trace the tilted ellipse from the ring artwork. Paint the far side before
  // the planet, so orbiting streaks disappear naturally at its limb.
  function rings(time:number,front:boolean) {
    const {x,y}=planets.ember;
    const band=images[front?'space/rings-front.png':'space/rings-back.png'];
    ctx.drawImage(band,x-102,y-52);
    for(let j=0;j<12;j++) {
      const radius=[78,82,86,94][j%4];
      const phase=time*turn/(32+j%4*4)+j*2.4;
      if((Math.sin(phase)>0)!==front) continue;
      ctx.fillStyle=j%2?'#fff6c5':'#ff956e';
      for(let k=0;k<16;k++) {
        const t=phase-k*.012;
        if((Math.sin(t)>0)!==front) break;
        const dx=radius*Math.cos(t);
        ctx.globalAlpha=.92-k*.055;
        ctx.fillRect(x+Math.round(dx),y+Math.round(-.29*dx+radius*.2*Math.sin(t)),2,1);
      }
    }
    ctx.globalAlpha=1;
  }

  return (time:number)=>{
    ctx.globalAlpha=.58;
    planet('sapphire',time,planets.sapphire);
    ctx.globalAlpha=1;
    rings(time,false);
    planet('ember',time,planets.ember);
    rings(time,true);
    const pearl=pearlOrbit(time);
    if(pearl.behind) planet('pearl',time,pearl);
    planet('lagoon',time,planets.lagoon);
    if(!pearl.behind) planet('pearl',time,pearl);
  };
}

// Cache the stationary ridges once; use only their brighter pixels for emission.
function emission(source:HTMLImageElement, diffuse:boolean) {
  const mask=document.createElement('canvas');
  mask.width=source.width; mask.height=source.height;
  const ctx=mask.getContext('2d')!;
  ctx.drawImage(source,0,0);
  const {width,height}=mask;
  const pixels=ctx.getImageData(0,0,width,height);
  const data=pixels.data;
  for(let i=0;i<data.length;i+=4){
    data[i+3]=Math.max(0,Math.max(data[i],data[i+1],data[i+2])-55);
  }
  ctx.putImageData(pixels,0,0);
  if(!diffuse) return mask;
  const halo=document.createElement('canvas');
  halo.width=width; halo.height=height;
  const blur=halo.getContext('2d')!;
  blur.filter='blur(6px)';
  blur.drawImage(mask,0,0);
  return halo;
}

export function skyRenderer(ctx:CanvasRenderingContext2D,images:Assets,seed:number) {
  const random=randomSource(seed);
  const drawPlanets=planetRenderer(ctx,images);
  const stars=Array.from({length:65},()=>({x:Math.floor(random()*width),y:Math.floor(random()*height),
    period:2+random()*6,phase:random()*6.28,dimension:random()>.7?7:5}));
  const sprites=layers.map(({image,position:[x,y]})=>{
    const sprite=images['space/'+image];
    const bloom=image==='nebula.png' || image==='pillars.png' ? emission(sprite,image==='nebula.png'):null;
    return {image,x,y,sprite,bloom};
  });
  let meteorAt=3, meteorX=445, meteorY=35, shipAt=9, shipY=128, direction=1, ship=ships[1];
  ctx.imageSmoothingEnabled=false;
  return (seconds:number)=>{
    ctx.fillStyle=sky.fill; ctx.fillRect(0,0,width,height);
    for(const {image,x,y,sprite,bloom} of sprites){
      if(image==='galaxy.png') {
        // Undo the original 2.1:1 projection, turn the arms, then project back.
        const angle=Math.atan2(.37,.93);
        ctx.save();ctx.translate(141,94);ctx.rotate(-angle);ctx.scale(1,1/2.1);
        ctx.rotate(seconds*Math.PI/90);ctx.scale(1,2.1);ctx.rotate(angle);
        ctx.drawImage(sprite,x-141,y-94);ctx.restore();
      } else ctx.drawImage(sprite,x,y);
      if(bloom){
        ctx.save(); ctx.globalCompositeOperation='screen';
        ctx.globalAlpha=image==='pillars.png' ? .18+.17*Math.sin(seconds*.38+y) : .34+.2*Math.sin(seconds*.27);
        ctx.drawImage(bloom,x,y);ctx.restore();
      }
      if(image==='stardust.png') {
        for(const star of stars){
          const brightness=(Math.sin(seconds*2*Math.PI/star.period+star.phase)+1)/2;
          ctx.globalAlpha=.08+.92*brightness**3;
          ctx.drawImage(images['space/spark.png'],star.x,star.y,star.dimension,star.dimension+2);
        }
        const t=seconds-meteorAt;
        if(t>=0 && t<1.2){
          ctx.globalAlpha=Math.sin(Math.PI*t/1.2);
          ctx.drawImage(images['space/meteor.png'],Math.round(meteorX-186*t),Math.round(meteorY+71*t));
        } else if(t>=1.2){
          meteorAt=seconds+10+random()*20; meteorX=random()*width+45; meteorY=random()*(height-50);
        }
        ctx.globalAlpha=1;
      }
    }
    drawPlanets(seconds);
    const flight=(seconds-shipAt)/15;
    if(flight>=0 && flight<1){
      const frame=images[`ships/${ship}.png`];
      ctx.save(); if(direction<0){ctx.translate(width,0);ctx.scale(-1,1);}
      ctx.drawImage(frame,Math.round(-70+flight*780),Math.round(shipY+flight*35),Math.round(frame.width*.55),Math.round(frame.height*.55));ctx.restore();
    } else if(flight>=1){
      shipAt=seconds+20+random()*30; shipY=random()*280; direction*=-1; ship=ships[Math.floor(random()*ships.length)];
    }
  };
}
