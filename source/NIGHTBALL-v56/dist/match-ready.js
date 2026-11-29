/* Match-start barrier. Only the host can authorize a network match to start.
   A new instance is created for every game/rematch, not every derby turn. */
(()=>{
 class MatchReady {
  constructor(id=null,role=null){this.id=id;this.role=role;this.local=false;this.peer=false;this.started=false;this.error=false;}
  ready(){this.local=true;this.error=false;}
  fail(){this.local=false;this.error=true;}
  packet(){return this.id?{t:'match-load',id:this.id,stage:this.started?'started':this.error?'error':this.local?'ready':'loading'}:null;}
  receive(m){
   if(!m||m.id!==this.id||!this.role||this.started)return false;
   if(['ready','started'].includes(m.stage))this.peer=true;
   else if(m.stage==='loading'||m.stage==='error')this.peer=false;
   if(this.role==='guest'&&m.stage==='begin'&&this.local){this.peer=true;this.started=true;return true;}
   return false;
  }
  advance(send){
   if(this.started||!this.local)return false;
   if(!this.role){this.started=true;return true;}
   if(this.role==='host'&&this.peer&&send({t:'match-load',id:this.id,stage:'begin'})){this.started=true;return true;}
   return false;
  }
 }
 globalThis.NightMatchReady=MatchReady;
})();
