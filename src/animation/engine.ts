import { cabins, CrewSimulation, roomBounds } from './crew';
import { skyAssets, skyRenderer, randomSource, type Assets } from './sky';
import { doors } from './doors.json';
import { lift } from './layout.json';

const directions=['front','right','back','left'];
function drawCrew(ctx:CanvasRenderingContext2D,sim:CrewSimulation,images:Assets){
  ctx.clearRect(0,0,512,563);
  for(const [id,frame] of sim.doorFrames){
    const [x,y,w,h]=doors[id].rect;
    ctx.drawImage(images[`doors/${id}.png`],frame*w,0,w,h,x,y,w,h);
  }
  ctx.drawImage(images['elevator.png'],lift.x,Math.round(sim.carY));
  for(const actor of sim.actors){
    if(!actor.visible) continue;
    const x=Math.round(actor.x)-8,y=Math.round(actor.y)-17;
    const riding=actor.x===lift.x+12 && actor.y===sim.carY+24;
    if(riding){
      ctx.save();ctx.beginPath();ctx.rect(lift.x+4,Math.round(sim.carY)+4,16,23);ctx.clip();
    } else if(actor.clip){
      const {left,right}=roomBounds(actor.clip);
      ctx.save();ctx.beginPath();ctx.rect(left,y,right-left,18);ctx.clip();
    }
    ctx.drawImage(images[`crew/${actor.name}.png`],actor.frame*40,directions.indexOf(actor.direction)*44,40,44,x,y,16,18);
    if(riding || actor.clip) ctx.restore();
  }
}

export function createEngine(sky:HTMLCanvasElement,deck:HTMLCanvasElement,seed=311) {
  const scene=sky.getContext('2d'), actors=deck.getContext('2d');
  if(!scene || !actors) return;
  const images:Assets={};
  const sim=new CrewSimulation(randomSource(seed));
  let frame=0, last=0, time=0, debt=0, nextSky=0;
  let paused=true, disposed=false;
  let drawSky:ReturnType<typeof skyRenderer> | undefined;
  function loop(timestamp:number){
    if(!drawSky || !actors || paused || disposed || document.hidden) return;
    const dt=last?Math.min(timestamp-last,100):0;
    last=timestamp; time+=dt; debt+=dt;
    let dirty=false;
    while(debt>=1000/60){
      dirty=sim.step(1000/60)||dirty;
      debt-=1000/60;
    }
    if(dirty) drawCrew(actors,sim,images);
    if(time>=nextSky){drawSky(time/1000);nextSky=time+32;}
    frame=requestAnimationFrame(loop);
  }
  function sync(){
    cancelAnimationFrame(frame); last=0;
    if(!paused && !document.hidden && drawSky && !disposed) frame=requestAnimationFrame(loop);
  }
  const files=[...skyAssets,'elevator.png',...cabins.map(c=>`crew/${c}.png`),...Object.keys(doors).map(key=>`doors/${key}.png`)];
  Promise.all(files.map(async file=>{
    const img=new Image(); img.src=`/crossroads/${file}`;
    await img.decode(); images[file]=img;
  })).then(()=>{
    if(disposed) return;
    drawSky=skyRenderer(scene,images,seed);actors.imageSmoothingEnabled=false;
    drawSky(0); sky.dataset.ready='';
    drawCrew(actors,sim,images); deck.dataset.ready=''; sync();
  }).catch(()=>{ /* CSS uses the still sky and occupancy if any sprite failed. */ });
  document.addEventListener('visibilitychange',sync);
  return {
    pause(value:boolean){paused=value;sync();},
    dispose(){disposed=true;cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',sync);},
  };
}
