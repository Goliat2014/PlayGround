export class SynthAudio {
 private ctx:AudioContext|null=null; private master:GainNode|null=null; private engineOsc:OscillatorNode|null=null; private engineGain:GainNode|null=null; muted=false;
 unlock(){if(!this.ctx){this.ctx=new AudioContext();this.master=this.ctx.createGain();this.master.gain.value=.18;this.master.connect(this.ctx.destination);this.engineOsc=this.ctx.createOscillator();this.engineGain=this.ctx.createGain();this.engineOsc.type='sawtooth';this.engineGain.gain.value=0;this.engineOsc.connect(this.engineGain);this.engineGain.connect(this.master);this.engineOsc.start();}if(this.ctx.state==='suspended')void this.ctx.resume();}
 setMuted(v:boolean){this.muted=v;if(this.master)this.master.gain.setTargetAtTime(v?0:.18,this.ctx!.currentTime,.04);}
 engine(speed:number){if(this.engineOsc&&this.ctx){this.engineOsc.frequency.setTargetAtTime(58+Math.min(190,Math.abs(speed)*2.1),this.ctx.currentTime,.08);this.engineGain!.gain.setTargetAtTime(Math.abs(speed)>.5?.045:0,this.ctx.currentTime,.12);}}
 tone(freq:number,duration=.18,type:OscillatorType='sine',volume=.18){if(!this.ctx||!this.master)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(volume,this.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+duration);o.connect(g);g.connect(this.master);o.start();o.stop(this.ctx.currentTime+duration);}
 cash(){this.tone(740,.12);window.setTimeout(()=>this.tone(990,.22),100);}
 alarm(){for(let i=0;i<5;i++)window.setTimeout(()=>this.tone(i%2?880:660,.18,'square',.1),i*210);}
 horn(){this.tone(220,.38,'sawtooth',.16);this.tone(277,.36,'sawtooth',.14);}
 squeal(){this.tone(1450,.22,'sawtooth',.055);}
 fanfare(){[523,659,784,1047].forEach((n,i)=>window.setTimeout(()=>this.tone(n,.35),i*130));}
 siren(active:boolean){if(active)this.tone(640,.22,'square',.035);}
 rain(active:boolean){if(active&&this.ctx&&this.master){const buffer=this.ctx.createBuffer(1,this.ctx.sampleRate, this.ctx.sampleRate);const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;const src=this.ctx.createBufferSource(),g=this.ctx.createGain(),filter=this.ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=720;src.buffer=buffer;src.loop=true;g.gain.value=.017;src.connect(filter);filter.connect(g);g.connect(this.master);src.start();}}
}
