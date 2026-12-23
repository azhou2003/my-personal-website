import manifest from './doors.json';
import { lift, rooms } from './layout.json';

export const cabins = ['pip','bloom','orbit','bolt','mochi','fenn','nova','inky'] as const;
export type Name = typeof cabins[number];
export type Door = keyof typeof manifest.doors;
type Facing = 'front' | 'right' | 'back' | 'left';
type Point = {x:number; y:number};

// Interior-local feet, never the upper-left corner of a sprite. Each free
// interval excludes furniture and terminal hit areas.
const floors = {
  hall: {y:132, spots:[45,76,108,279,304,465]},
  library: {y:311, spots:[59,92,122,150]},
  workshop: {y:311, spots:[360,391,422,454]},
  lounge: {y:484, spots:[80,106,210,236,258]},
  bridge: {y:484, spots:[409,436,449]},
};
export type Room=keyof typeof floors;
type Destination = Room | 'cabin';
const bounds = {hall:rooms.hall,library:rooms.library,workshop:rooms.workshop,lounge:rooms.crew,bridge:rooms.social};

export function roomBounds(room:Room) {
  const [left,,width]=bounds[room];
  return {left:left+5,right:left+width-5};
}
const homes: Record<Name,[Room,number]> = {
  pip:['hall',279], bloom:['hall',45], orbit:['library',59], bolt:['workshop',454],
  mochi:['hall',108], fenn:['hall',465], nova:['bridge',436], inky:['lounge',210],
};

export interface Actor extends Point {
  name: Name;
  room: Room | 'cabin' | 'transit';
  direction: Facing;
  frame: number;
  visible: boolean;
  availableAt: number;
  clip?:Room;
}

type Command =
  | {kind:'walk'; x:number; clip?:Room}
  | {kind:'door'; id:Door; frame:number}
  | {kind:'place'; point:Point; visible:boolean; direction:Facing; clip?:Room}
  | {kind:'lift'; y:number; riding:boolean}
  | {kind:'wait'; ms:number};

const lowerY=346, upperY=168, liftX=lift.x+12;
const atriumX=manifest.doors.atrium.threshold[0];

function door(id:Door,open:boolean):Command {
  return {kind:'door',id,frame:open ? 8 : 0};
}
function place(x:number,y:number,visible:boolean,direction:Facing='front',clip?:Room):Command {
  return {kind:'place',point:{x,y},visible,direction,clip};
}

function ride(up:boolean): Command[] {
  const start=up ? lift.bottomY : lift.topY;
  const end=up ? lift.topY : lift.bottomY;
  const from=up?'lift-bottom':'lift-top', to=up?'lift-top':'lift-bottom';
  return [
    {kind:'walk',x:liftX},place(liftX,up?lowerY:upperY,true,'back'),
    {kind:'lift',y:start,riding:false},door(from,true),
    place(liftX,start+24,true),door(from,false),
    {kind:'lift',y:end,riding:true},door(to,true),
    place(liftX,up?upperY:lowerY,true),door(to,false),
  ];
}

// The atrium is the only connection between the visible rooms and the hall.
// The passage behind it is off camera; never tween an actor through the hull.
function route(actor:Actor,target:Destination,spot:number,exit:number,entry:number):Command[] {
  if(actor.room===target) return [{kind:'walk',x:spot}];
  const cabinX=manifest.doors[actor.name].threshold[0];
  const commands:Command[]=[];
  if(actor.room==='cabin') {
    commands.push(door(actor.name,true),place(cabinX,lowerY,true),door(actor.name,false),
      ...ride(true),{kind:'walk',x:atriumX});
  } else {
    if(actor.room==='transit') throw Error('Cannot reroute a moving actor');
    commands.push({kind:'walk',x:exit,clip:actor.room},
      place(exit,actor.y,false),{kind:'wait',ms:380},
      door('atrium',true),place(atriumX,upperY,true));
  }
  if(target==='cabin') {
    commands.push({kind:'walk',x:atriumX-20},door('atrium',false),
      ...ride(false),{kind:'walk',x:cabinX},place(cabinX,lowerY,true,'back'),
      door(actor.name,true),place(cabinX,lowerY,false),door(actor.name,false));
  } else {
    if(actor.room==='cabin') commands.push(door('atrium',true));
    commands.push(place(atriumX,upperY,true,'back'),{kind:'wait',ms:350},
      place(atriumX,upperY,false),door('atrium',false),{kind:'wait',ms:320},
      place(entry,floors[target].y,true,entry<spot?'right':'left',target),
      {kind:'walk',x:spot,clip:target});
  }
  return commands;
}

export class CrewSimulation {
  actors:Actor[]=cabins.map(name=>{
    const [room,x]=homes[name];
    return {name,x,y:floors[room].y,room,direction:'front',frame:0,visible:true,availableAt:0};
  });
  doorFrames=new Map<Door,number>();
  carY=lift.restY;
  private elapsed=0;
  private nextTrip=1800;
  private nextAction=0;
  private queue:{name:Name;target:Destination}[]=[];
  private active?: {actor:Actor; target:Destination; steps:Command[]};

  constructor(private random:()=>number=Math.random) {}

  request(name:Name,target:Destination) {
    if(this.active?.actor.name!==name && !this.queue.some(item=>item.name===name)) this.queue.push({name,target});
  }

  private pick<T>(values:T[]) { return values[Math.floor(this.random()*values.length)]; }

  private clear(actor:Actor,room:Room,a:number,b:number) {
    return !this.actors.some(other=>other!==actor && other.room===room &&
      other.x>Math.min(a,b)-17 && other.x<Math.max(a,b)+17);
  }

  // Start just outside the playable area, clipped by the jamb. Prefer the
  // nearest side but never cross another resident to reach a room edge.
  private edge(actor:Actor,room:Room,x:number) {
    const {left,right}=roomBounds(room);
    return [left-8,right+8].sort((a,b)=>Math.abs(x-a)-Math.abs(x-b))
      .find(side=>this.clear(actor,room,x,side));
  }

  private start(actor:Actor,requested?:Destination) {
    if(actor.room==='transit') return;
    const home=homes[actor.name][0];
    const choice=this.random();
    const target=requested ?? (actor.room==='cabin' ? home : choice<.55 ? actor.room :
      choice<.85 ? 'cabin' : this.pick(Object.keys(floors) as Room[]));
    const walk=actor.room===target;
    if(walk && target==='cabin') return;
    const exit=walk || actor.room==='cabin' ? actor.x : this.edge(actor,actor.room,actor.x);
    if(exit===undefined) return;
    let spot=0,entry=0;
    if(target!=='cabin') {
      const places=floors[target].spots.flatMap(x=>{
        if(walk && (actor.x===x || Math.abs(actor.x-x)>=65)) return [];
        const side=walk ? actor.x : this.edge(actor,target,x);
        return side!==undefined && this.clear(actor,target,x,side) ? [{x,side}] : [];
      });
      if(!places.length) return;
      const choice=this.pick(places);
      spot=choice.x; entry=choice.side;
    }
    this.active={actor,target,steps:route(actor,target,spot,exit,entry)};
    actor.room='transit';
  }

  // One reservation covers the destination, doors and lift. Releasing it
  // only at arrival prevents conflicting calls without a pathfinding engine.
  step(ms:number) {
    this.elapsed+=ms;
    if(!this.active) {
      if(!this.queue.length && this.elapsed<this.nextTrip) return false;
      // A traveler between two residents must wait for an outer one to leave.
      const waiting=this.queue.length;
      for(let i=0;i<waiting && !this.active;i++) {
        const requested=this.queue.shift()!;
        const actor=this.actors.find(a=>a.name===requested.name)!;
        this.start(actor,requested.target);
        if(!this.active && requested.target!==actor.room) this.queue.push(requested);
      }
      if(!this.active && this.elapsed>=this.nextTrip){
        const eligible=this.actors.filter(a=>a.availableAt<=this.elapsed);
        if(eligible.length) this.start(this.pick(eligible));
      }
      if(!this.active) {
        this.nextTrip=this.elapsed+1000;
        return false;
      }
    }
    const {actor,target,steps}=this.active;
    const command=steps[0];
    this.nextAction+=ms;
    switch(command.kind) {
      case 'walk': {
        actor.clip=command.clip;
        const dx=command.x-actor.x;
        actor.direction=dx>0?'right':'left';
        actor.x+=Math.sign(dx)*Math.min(Math.abs(dx),ms*.029);
        actor.frame=1+Math.floor(this.nextAction/110)%8;
        if(actor.x!==command.x) return true;
        break;
      }
      case 'door': {
        if(this.nextAction<manifest.frameMs) return false;
        this.nextAction-=manifest.frameMs;
        const {id,frame}=command;
        const current=this.doorFrames.get(id)??manifest.doors[id].rest;
        const next=current+Math.sign(frame-current);
        if(next===manifest.doors[id].rest) this.doorFrames.delete(id);
        else this.doorFrames.set(id,next);
        if(next!==frame) return true;
        break;
      }
      case 'lift': {
        const dy=command.y-this.carY;
        this.carY+=Math.sign(dy)*Math.min(Math.abs(dy),ms*.055);
        if(command.riding) actor.y=this.carY+24;
        if(this.carY!==command.y) return true;
        break;
      }
      case 'place':
        Object.assign(actor,command.point,{visible:command.visible,direction:command.direction,clip:command.clip});
        break;
      case 'wait': if(this.nextAction<command.ms) return false;
    }
    actor.frame=0;
    this.nextAction=0;
    steps.shift();
    if(!steps.length) {
      actor.room=target;
      actor.clip=undefined;
      actor.availableAt=this.elapsed+15000+this.random()*30000;
      this.nextTrip=this.elapsed+2500+this.random()*4500;
      actor.direction='front';
      this.active=undefined;
    }
    return true;
  }
}
