const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const m = require("../src/assets/js/ph-analysis.js");
const close = (got, want, epsilon = 1e-8) => assert.ok(Math.abs(got-want) < epsilon, got+" ≠ "+want);

test("the equilibrium conserves strong-ion charge and its derivative matches buffer capacity", () => {
  for (const ph of [6,7,8,9.3,10]) {
    for (const c of [0,20,40,100]) {
      for (const pka of [6,8,10]) {
        const s = m.state(ph,c,pka);
        close(s.oh*s.h,0.01);
        close(m.invert(s.q,c,pka),ph);
        const h = 1e-5;
        const diff = (m.state(ph+h,c,pka).q-m.state(ph-h,c,pka).q)/(2*h);
        close(s.beta, diff, 1e-6);
        for (const delta of [-10,-1,0,1,10]) {
          const r = m.pulse(ph,c,pka,delta);
          close(m.state(r.final,c,pka).q, s.q+delta);
          if (delta) assert.ok((r.final-ph)*delta > 0);
        }
      }
    }
  }
  close(m.pulse(8,0,8,-1).final,6.9783,0.0001);
  close(m.pulse(8,40,8,-1).final,7.9604,0.0001);
  close(m.invert(49.50495,0,8),9.69465,0.00001);
});

test("both records identify the gains, delays and time scales used by SIMC", () => {
  const vessel = m.identify(m.models.vessel), batch = m.identify(m.models.batch);
  close(vessel.gain,.08);
  close(batch.gain,.0015);
  close(vessel.tau,36);
  close(vessel.delay,6);
  close(batch.delay,6);
  close(m.response(m.models.vessel,42),8.25284822);
  close(m.tune(vessel,12).kc,25);
  close(m.tune(vessel,24).ti,36);
  close(m.tune(batch,12).kc,1/.027);
  close(m.tune(batch,24).ti,120);
  const board = m.tune({gain:.002,tau:null,delay:8},17);
  assert.deepEqual(board,{kc:20,ti:100});
});

test("propagation, integral memory and setpoint weighting match the one-second recurrence", () => {
  const c=m.coefficients(m.models.vessel);
  const r=m.simulate(c).samples;
  close(r[10].p,5);
  close(r[10].i,0);
  close(r[11].i,5/36);
  close(r[16].ph,8);
  close(r[17].ph,8+.4*(1-Math.exp(-1/36)));
  const d=m.simulate({...c, noise:true, td:4}).samples;
  close(d[1].d,-.5);
  for(const model of Object.values(m.models)){
    const load=m.coefficients(model,{event:"load"});
    assert.deepEqual(m.simulate(load),m.simulate({...load,weight:0}));
    const noKick=m.simulate(m.coefficients(model,{weight:0,td:4}));
    close(noKick.samples[10].u,0);
    close(noKick.samples[10].d,0);
  }
});

test("compare feedback magnitude and phase to a separate sinusoidal steady-state calculation", () => {
  // Drive the actual discrete P, I, D recurrences and the plant with a unit sine.
  // Over complete periods the constant integral offset disappears from the projection.
  for (const model of Object.values(m.models)) {
    for(const td of [0,4,8]){
      const c=m.coefficients(model,{td,extra:8,multiplier:1.6});
      for(const period of [40,100,240]){
        const w=2*Math.PI/period;
        const theory=m.frequency(c,w);
        let i=0,filtered=0,y=0,real=0,imag=0;
        const output=[];
        for(let t=0;t<2000+period;t++){
          const wave=Math.sin(w*t);
          filtered+=(wave-Math.sin(w*(t-1))-filtered)/3;
          // Mean-zero periodic initialization of the integrator for a sine input.
          if (!t) i=-0.5*c.kc/(c.ti*Math.tan(w/2));
          output.push(c.kc*wave+i+c.kc*td*filtered);
          if(t>=2000){
            real+=y*wave*2/period;
            imag+=y*Math.cos(w*t)*2/period;
          }
          i+=c.kc*wave/c.ti;
          y=c.a*y+c.b*(output[t-c.delay]||0);
        }
        close(real,theory.mag*Math.cos(theory.phase));
        close(imag,theory.mag*Math.sin(theory.phase));
      }
    }
  }
});

test("exact margin changes under pure delay and the printed robustness comparisons hold", () => {
  const original = m.coefficients(m.models.vessel);
  const nominal=m.margin(original);
  const delayed=m.margin({...original,delay:14});
  close(nominal.wc,delayed.wc);
  close(nominal.pm-delayed.pm,nominal.wc*8*180/Math.PI);
  close(nominal.delayRoom-delayed.delayRoom,8);
  for(const [lambda,multiplier,extra,pm,iae,travel] of [
    [12,1,0,69.211,6.376,11.172],[12,1.6,8,16.832,17.944,45.929],[24,1.6,8,45.836,10.974,11.686]
  ]){
    const c=m.coefficients(m.models.vessel,{lambda,multiplier,extra});
    const sim=m.simulate(c),margin=m.margin(c);
    close(m.frequency(c,margin.wc).mag,1);
    close(pm,margin.pm,.001);
    close(iae,sim.iae,.001);
    close(travel,sim.travel,.001);
  }
  for (const model of Object.values(m.models)) {
    const extreme = m.simulate(m.coefficients(model,{lambda:6,extra:30,multiplier:3,noise:true,td:8}));
    assert.ok(extreme.outside);
    assert.ok(extreme.samples.some(r=>r.held));
    for(const row of extreme.samples){
      assert.ok(Number.isFinite(row.ph) && Math.abs(row.u)<=10);
      if(row.held) assert.equal(row.di,0);
    }
  }
});

test("each §11.9 illustration is reproducible and the guide includes all four routes", () => {
  const html=fs.readFileSync(path.join(__dirname,"../DeltaV_Study_Guide.html"),"utf8").replaceAll("\r\n","\n");
  const chapter=html.split("<!-- PH_DEPTH_BEGIN -->")[1].split("<!-- PH_DEPTH_END -->")[0];
  assert.equal((chapter.match(/<section /g)||[]).length,10);
  assert.equal((chapter.match(/<polyline /g)||[]).length,6);
  assert.ok(require("./ph-figures.cjs").update(chapter)===chapter);
  for(const key of ["balance","fit","challenge","faults"]) assert.ok(chapter.includes('ph-mastery.html#'+key+'"'));
});
