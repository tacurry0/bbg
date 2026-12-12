'use strict';
// Test-only observation of completed real renders. A later, correctly hidden
// frame must not erase proof that this particular card actually appeared.
function recordVarietyReveal(state,sample){
 if(!state||state.window!==sample.window||state.serial!==sample.serial)state={window:sample.window,serial:sample.serial,frames:[],first:null,visible:null,expired:null,latest:null};
 state.latest=sample;if(state.frames.length<24)state.frames.push(sample);
 state.first??=sample;
 if(!state.visible&&sample.n===25&&sample.pyro==='variety-all'&&sample.visible===true&&Number.isFinite(sample.age)&&Number.isFinite(sample.duration)&&sample.age>=0&&sample.age<sample.duration)state.visible=sample;
 if(!state.expired&&sample.age>=sample.duration&&sample.visible===false)state.expired=sample;
 return state;
}
module.exports={recordVarietyReveal};
