// Independent practice for the Chapter 11 training models. All numeric inputs are fictional.
(function (root) {
  "use strict";
  const model = typeof module === "object" && module.exports ? require("./ph-analysis.js") : root.PhAnalysis;
  const guide = id => "DeltaV_Study_Guide.html#" + id;
  const fit = "ph-mastery.html#fit";
  const challenge = "ph-mastery.html#challenge";
  const chemistry = "ph-mastery.html#balance";
  const trend = n => "ph-control.html?lesson=" + n;
  const round = (v, digits = 2) => +v.toFixed(digits);
  const fixed = (v, digits = 2) => v.toFixed(digits);
  const eq = (v, digits) => String(round(v, digits));
  const families = [];
  // Every version includes a setup, an expected answer, reasoning and a common error.
  function skill(id, title, link, versions, build) {
    families.push({ id, title, link, versions: versions.length, oral: false,
      build: n => ({ ...build(...versions[n]), title, link, id, oral: false }) });
  }

  skill("command", "Find the PID output", trend(1), [[9.6,14],[9.2,16],[6.8,12],[9.5,18],[7.4,16],[8.7,20]], (pv,k) => {
    const e = 8 - pv, p = k*e;
    return {
      prompt: "The loop uses proportional action only. What output goes to the splitter?",
      givens: [["Working SP","8.00 pH"],["Probe PV",fixed(pv)+" pH"],["Gain",k+" pts/pH"],["Bias","50%"]],
      unit:"%", digits:1, value:50+p,
      hint:"Use working SP minus measured PV. Add the signed P contribution to the bias.",
      steps:["Error = 8.00 − "+fixed(pv)+" = "+fixed(e)+" pH.",
        "P = "+k+" × ("+fixed(e)+") = "+eq(p)+" points.",
        "Output = 50 + ("+eq(p)+") = "+eq(50+p)+"%. This is the splitter input."],
      traps:[[50-p,pv>8 ? "The sign is reversed. A high pH moves this model toward the acid side, below 50%." :
        "The sign is reversed. A low pH moves this model toward the base side, above 50%."],
        [p,"That is P alone. Include the neutral bias."]],
      why:"What does the output tell you about actual chemical flow?",
      transfer:"It gives a request. Check independent flow or position evidence to determine what was delivered."
    };
  });

  skill("split", "Read the split range", "index.html?math=split",
    [[27.6,"acid"],[75.5,"base"],[12,"acid"],[50,"base"],[63,"base"],[31.5,"acid"]], (u,side) => {
    const edge = side === "acid" ? 49 : 51;
    const gap = side === "acid" ? edge-u : u-edge;
    const value = Math.max(0,gap)*100/49;
    return {
      prompt:"What percentage demand leaves the "+side+" branch? Both outputs are available.",
      givens:[["PID output",eq(u)+"%"],["Acid range","0–49%"],["Both off","49–51%"],["Base range","51–100%"]],
      unit:"%", digits:1, value,
      hint:"Measure the distance from the active edge of the deadband. Each active branch spans 49 points.",
      steps:[gap > 0 ? "The "+side+" branch is active. Its zero-demand edge is "+edge+"%." : "This input is in the neutral band. Both demands are zero.",
        "Active distance = "+eq(Math.max(0,gap))+" points.",
        "Demand = "+eq(Math.max(0,gap))+" × 100 / 49 = "+fixed(value,1)+"%."],
      traps:[[u,"You copied the splitter input. The branch has its own range and slope."],
        [Math.max(0,gap),"That is a distance in input points. Rescale the 49-point span to 100%."]],
      why:"Why is tracking to 0% different from tracking to 50%?",
      transfer:"In this mapping, 0% requests full acid. Tracking at 50% places both demands in the neutral band."
    };
  });

  skill("integral", "Update the integral", trend(3), [[-22.4,18,0],[-12,30,-4],[9,12,-3],[15,25,2],[-8,40,2],[14,20,-1]], (p,ti,i) => ({
    prompt:"What will the stored I term be at the next sample? Integration is enabled and the output is within limits.",
    givens:[["P now",p+" pts"],["Stored I",i+" pts"],["Reset time",ti+" s"],["Sample","1 s"]],
    unit:"points", digits:2, value:i+p/ti,
    hint:"The one-second increment is P divided by reset time. Keep its sign and add it to the existing I.",
    steps:["I increment = "+p+" × 1 / "+ti+" = "+fixed(p/ti,4)+" points.",
      "Next I = "+i+" + ("+fixed(p/ti,4)+") = "+fixed(i+p/ti)+" points.",
      "The current command still uses the stored I from the start of the sample."],
    traps:[[p/ti,"That is the increment alone. Retain the previous integral."],[i-p/ti,"Keep the sign of the P term when updating the integral."]],
    why:"If you double the reset time, what changes?",
    transfer:"For this same P and sample interval, the magnitude of the next increment halves. The previously stored value remains."
  }));

  skill("delay", "Trace a delayed correction", trend(2), [[23,13],[34,8],[46,12],[17,6],[38,9],[28,11]], (t,d) => ({
    prompt:"Which command timestamp is starting to affect the tank now? Give the time from the start of the run.",
    givens:[["Current time",t+" s"],["Mixing delay",d+" s"],["Sample","1 s"]],
    unit:"s", digits:0, value:t-d, hint:"Work backward from the current time by the transport delay.",
    steps:["Command time = "+t+" − "+d+" = "+(t-d)+" s.",
      "That correction acts during "+t+"–"+(t+1)+" s. The first tank sample that includes it appears at "+(t+1)+" s."],
    traps:[[t+d,"That is when the command issued now will arrive. The question asks which earlier command is arriving."],[t,"The current command is still in transit."]],
    why:"Why could the probe and the tank be on opposite sides of target?",
    transfer:"The probe follows the tank with a lag. The controller sees the measurement while earlier requests continue to affect the tank."
  }));

  skill("gain", "Estimate steady gain", fit, [[8,8.4,5],[7.8,8.1,6],[8.2,8.5,4],[7.9,8.3,4],[8.1,8.46,6]], (y,end,u) => ({
    prompt:"The step record settles at a new plateau. What is the steady process gain K?",
    givens:[["Initial",fixed(y)+" pH"],["Plateau",fixed(end)+" pH"],["Input step","+"+u+" pts"]],
    unit:"pH/point", digits:3, value:(end-y)/u,
    hint:"Find the total change in pH. Divide by the input change.",
    steps:["ΔpH = "+fixed(end)+" − "+fixed(y)+" = "+fixed(end-y)+".",
      "K = "+fixed(end-y)+" / "+u+" = "+fixed((end-y)/u,3)+" pH per point."],
    traps:[[end-y,"You found the full response. Normalize it by the size of the step."],[u/(end-y),"That is the inverse gain. Check the requested units."]],
    why:"What would make this gain estimate inappropriate?",
    transfer:"A sustained ramp with no plateau needs a rate gain. A disturbance during the record can also corrupt the estimate."
  }));

  skill("lag", "Separate lag from delay", fit, [[42,6],[54,8],[60,10],[38,4],[71,11]], (mark,delay) => ({
    prompt:"A first-order record reaches 63.21% of its final change at the marked time. Find the time constant τ.",
    givens:[["Step issued","0 s"],["Response starts",delay+" s"],["63.21% mark",mark+" s"]],
    unit:"s", digits:0, value:mark-delay, hint:"The exponential response starts only after the delay.",
    steps:["The 63.21% point is one time constant after the response starts.",
      "τ = "+mark+" − "+delay+" = "+(mark-delay)+" s."],
    traps:[[mark,"This includes transport delay. Start timing the lag at the first response."]],
    why:"Why can a short trend lead you to choose the wrong model?",
    transfer:"The early part of a slow exponential can look like a ramp. Look at the later slope and verify the actual step."
  }));

  skill("rate", "Identify a batch rate gain", fit, [[5,40,.30],[4,40,.32],[6,30,.18],[5,20,.25],[4,50,.30]], (step,dt,dy) => ({
    prompt:"The batch record keeps rising at a constant rate. Calculate the rate gain k′.",
    givens:[["Input step","+"+step+" pts"],["At 20 s","8.10 pH"],["At "+(20+dt)+" s",fixed(8.10+dy)+" pH"]],
    unit:"pH/(point·s)", digits:4, value:dy/dt/step,
    hint:"Calculate pH change per second first. Divide that slope by the step size.",
    steps:["Late slope = ("+fixed(8.10+dy)+" − 8.10) / "+dt+" = "+fixed(dy/dt,5)+" pH/s.",
      "k′ = "+fixed(dy/dt,5)+" / "+step+" = "+fixed(dy/dt/step,4)+" pH/(point·s)."],
    traps:[[dy/dt,"This is the slope before accounting for step size."],[dy/step,"You treated a ramp as a plateau. Include elapsed seconds."]],
    why:"Why does a batch record keep moving?",
    transfer:"A persistent inventory imbalance integrates. A local straight-line approximation can fail as the chemical sensitivity changes."
  }));

  skill("simc", "Calculate SIMC PI gain", guide("ph-simc"),
    [[36,.08,6,12],[36,.08,6,24],[40,.1,5,15],[48,.06,8,12],[30,.05,5,25]], (tau,gain,delay,lambda) => ({
      prompt:"For this first-order classroom model, calculate the SIMC proportional gain Kc in output points per pH.",
      givens:[["Process K",gain+" pH/pt"],["Time constant τ",tau+" s"],["Delay θ",delay+" s"],["Target λ",lambda+" s"]],
      unit:"pts/pH", digits:2, value:model.tune({tau,gain,delay},lambda).kc,
      hint:"Use Kc = τ / [K(λ + θ)] for the first-order model.",
      steps:["λ + θ = "+lambda+" + "+delay+" = "+(lambda+delay)+" s.",
        "Kc = "+tau+" / ("+gain+" × "+(lambda+delay)+") = "+fixed(tau/(gain*(lambda+delay)))+" points/pH."],
      traps:[[tau/(gain*lambda),"You left out the fitted delay. It belongs in the denominator."]],
      why:"What is the consequence of choosing a larger λ in this equation?",
      transfer:"It reduces Kc. Compare tracking, load rejection, command travel and margin before defending the choice."
    }));

  skill("buffer", "Estimate local sensitivity", chemistry, [[40,20],[20,40],[60,20],[40,10],[10,30]], (c0,c1) => {
    const a = model.state(8,c0,8).beta, b = model.state(8,c1,8).beta;
    return {
      prompt:"At fixed pH, how many times the old chemical sensitivity is the new one? Give the ratio new / old.",
      givens:[["Old β",fixed(a,3)],["New β",fixed(b,3)],["Both units","µeq/L per pH"]],
      unit:"×", digits:2, value:a/b, hint:"Local sensitivity is 1/β. Form the ratio of the two reciprocals.",
      steps:["New / old = (1 / β new) / (1 / β old).",
        "Ratio = "+fixed(a,3)+" / "+fixed(b,3)+" = "+fixed(a/b)+"×."],
      traps:[[b/a,"You compared buffer capacities. Sensitivity varies inversely with capacity."]],
      why:"Why is this insufficient to predict the complete loop response?",
      transfer:"The local slope captures chemistry. Volume, mixing, the active splitter branch and delivered flow also matter."
    };
  });

  skill("weighted", "Weight a setpoint step", challenge, [[25,.2,.4],[20,.3,.5],[15,.2,.8],[30,.1,.6],[25,.4,.2]], (kc,sp,w) => ({
    prompt:"A setpoint step occurs while the measured deviation stays at zero. What is the immediate P contribution?",
    givens:[["Kc",kc+" pts/pH"],["SP change","+"+sp+" pH"],["P weight w",w],["PV change","0 pH"]],
    unit:"points", digits:2, value:kc*w*sp, hint:"Use P = Kc(wr − y), with setpoint and measurement expressed as deviations.",
    steps:["Weighted change = "+w+" × "+sp+" = "+eq(w*sp)+" pH.",
      "P = "+kc+" × "+eq(w*sp)+" = "+fixed(kc*w*sp)+" points."],
    traps:[[kc*sp,"That is the response with weight 1. Apply the reference weight to the setpoint term."]],
    why:"What changes under a pure load disturbance at zero setpoint deviation?",
    transfer:"Changing w alone leaves the feedback path unchanged. With r = 0 the weighted reference term stays zero."
  }));

  skill("derivative", "Calculate filtered D", trend(7), [[14,4,.08],[25,4,.015],[18,3,-.06],[12,5,.03],[20,2,-.09]], (kc,td,dy) => ({
    prompt:"The filtered slope starts at zero and follows one third of the new slope each second. Find D on measurement after one second.",
    givens:[["Kc",kc+" pts/pH"],["D time",td+" s"],["PV change",dy+" pH"],["Interval","1 s"]],
    unit:"points", digits:2, value:-kc*td*dy/3, hint:"Filter the PV slope first. D on measurement opposes that slope.",
    steps:["Filtered slope = "+dy+" / 3 = "+fixed(dy/3,5)+" pH/s.",
      "D = −"+kc+" × "+td+" × ("+fixed(dy/3,5)+") ≈ "+fixed(-kc*td*dy/3)+" points."],
    traps:[[-kc*td*dy,"That is the unfiltered result. Apply the one-third filter."],[kc*td*dy/3,"D on PV opposes the measured slope. Check its sign."]],
    why:"Can you see a D contribution before the true tank has changed?",
    transfer:"Yes. A change in measurement noise changes the observed slope, even when the tank state is steady."
  }));

  skill("margin", "Convert phase to delay", guide("ph-margin"), [[-150,.1],[-135,.05],[-160,.08],[-120,.12],[-145,.07]], (phase,w) => ({
    prompt:"The linear model has a single unity crossing. How much additional pure delay would consume the remaining phase margin?",
    givens:[["Phase at crossing",phase+"°"],["Crossover ωc",w+" rad/s"]],
    unit:"s", digits:2, value:(180+phase)*Math.PI/180/w,
    hint:"Add 180° to get phase margin. Convert degrees to radians before dividing by ωc.",
    steps:["Margin = 180° + ("+phase+"°) = "+(180+phase)+"°.",
      "In radians this is "+fixed((180+phase)*Math.PI/180,5)+".",
      "Delay reserve ≈ "+fixed((180+phase)*Math.PI/180,5)+" / "+w+" = "+fixed((180+phase)*Math.PI/180/w)+" s."],
    traps:[[(180+phase)/w,"You divided degrees by radians per second. Convert to radians first."],[180+phase,"That is the margin in degrees. The question asks for time."]],
    why:"When does this calculation stop being a reliable prediction?",
    transfer:"The local linear argument assumes fixed loop magnitude and extra pure delay. Saturation, changes in gain or a different operating point can change the result."
  }));

  function oral(id, title, link, cases) {
    families.push({id,title,link,oral:true,versions:cases.length,
      build:n=>({id,title,link,oral:true,...cases[n]})});
  }
  oral("handover","Explain a delayed response",trend(2),[
    {
      prompt:"The tank is below target and the controller still requests acid. Explain the mismatch to the incoming shift. Name one conclusion you cannot yet make.",
      givens:[["At 23 s","SP 8.00"],["Tank","7.79 pH"],["Probe","8.19 pH"],["Mixing delay","13 s"]],
      hint:"Separate what the controller sees, what is arriving now and what you would need to prove a fault.",
      steps:["The controller sees 8.19, so SP − PV is −0.19 pH even though the modeled tank is at 7.79.",
        "The command reaching the tank at 23 s was issued at 10 s. Stored I can also sustain acid demand.",
        "The readings alone cannot establish a stuck valve. Compare accepted demand, position and independent flow."],
      why:"What if the probe has just fallen below target too?",
      transfer:"P changes sign. Stored I and the command already in transit can still favor acid."
    },{
      prompt:"P is now positive. Why is acid still requested? Explain how to distinguish ordinary integral memory from windup.",
      givens:[["Bias","50%"],["P","+0.44 pts"],["Stored I","−13.88 pts"],["D","0 pts"]],
      hint:"Reconstruct the sum. Use the 49% splitter edge. Ask what the output could deliver while I was accumulating.",
      steps:["50 + 0.44 − 13.88 = 36.56%. The negative stored integral outweighs the current P term.",
        "Below 49%, the acid branch remains active in this mapping.",
        "Check whether integration kept pushing into an unavailable direction at a limit. Negative I alone cannot prove windup."],
      why:"Would reaching 50% prove that all acid flow stopped?",
      transfer:"It establishes zero requested demand. Actual delivery and material in transit require separate evidence."
    }
  ]);
  oral("authority","Identify who owns the command","ph-mastery.html#faults",[
    {
      prompt:"A colleague proposes increasing gain because output is stuck at 50%. Explain what to check first in the Chapter 11 training diagram.",
      givens:[["Target","AUTO"],["Actual","IMan"],["Tracking","Off"],["Both AOs","MAN"]],
      hint:"Distinguish requested mode from actual mode and follow the return path.",
      steps:["AUTO is the request. Actual IMan means the free-running PI equation cannot explain the command here.",
        "Both downstream AOs are manual. Trace their status through SPLTR1 and the return to PID1.",
        "The 50% demand gives no proof of manual stem positions or actual flow. Check the available feedback before blaming gain."],
      why:"What evidence would support tracking instead?",
      transfer:"Active tracking with actual LO and a matching TRK_VAL would support that explanation."
    },{
      prompt:"Two controllers show 50% output. Explain why the same number does not establish the same cause.",
      givens:[["Loop A","LO"],["A tracking","On · 50%"],["Loop B","IMan"],["B outputs","Both MAN"]],
      hint:"Trace the source of each command. Distinguish demand from position.",
      steps:["A is following its tracking request. TRK_VAL is 50%.","B lacks downstream authority in this training example. Inspect both return signals.",
        "Neither reading alone proves delivered flow. Check independent position and flow evidence."],
      why:"Why could changing gain have no immediate effect?",
      transfer:"The automatic control calculation may lack authority over the current command."
    }
  ]);
  oral("quality","Defend the HOLD branch","predict.html?ch=11&lab=12a5",[
    {
      prompt:"Explain why discharge stops with a plausible pH reading. Give the triggering clause, the branch and the simulated equipment response.",
      givens:[["Command","DISCHARGE"],["AI001","8.00 pH"],["Status","Bad"],["Level","46%"]],
      hint:"There are three OR tests in CND3. The interrupted command selects the HOLD branch.",
      steps:["The low and high tests are false. The discharge status clause alone makes CND3 true.",
        "The interrupted command is DISCHARGE, which selects H4000 in this example.",
        "P02 stops and XV05 selects RECIRC. Treatment probe averaging cannot establish discharge quality."],
      why:"What changes at pH 10.00 with Good status and no other faults?",
      transfer:"The high comparison is strictly greater than 10.00. Equality leaves it false."
    },{
      prompt:"Two reports end at H4000. Explain why their first investigation should differ.",
      givens:[["Command","DISCHARGE"],["Report A","8.00 · Bad"],["Report B","10.80 · Good"]],
      hint:"Identify which OR clause fired and which command was interrupted.",
      steps:["A trips on AI001 status even with an in-range reading.","B trips on the high reading even with Good status.",
        "Both interrupt discharge, selecting H4000. Compare value and quality together before inferring the cause."],
      why:"Does a common HOLD branch prove a common root cause?",
      transfer:"It identifies the interrupted command in this example. The initiating evidence can differ."
    }
  ]);
  oral("defend","Defend a tuning decision",challenge,[
    {
      prompt:"The plant model gained 60% in sensitivity and eight seconds in delay. Defend a candidate on the same test and name a limitation.",
      givens:[["λ 12 · IAE","17.94 pH·s"],["λ 24 · IAE","10.97 pH·s"],["Travel","45.9 vs 11.7 pts"],["Margin","16.8° vs 45.8°"]],
      hint:"Compare performance, actuator command motion and the boundary of the model.",
      steps:["For this identical disturbance record, λ = 24 has lower integrated absolute error.",
        "It also commands less movement and has more modeled phase margin.",
        "The comparison is local and finite. Different operating points, limits or disturbances can change the conclusion."],
      why:"Can you infer real valve wear from commanded travel alone?",
      transfer:"No. Independent actuator behavior and mechanical evidence are missing."
    },{
      prompt:"Derivative action improved the modeled margin. Should you call it the better run? Defend a limited conclusion.",
      givens:[["Noise","±0.015 pH"],["Travel PI","91.3 pts"],["Travel PID","220.2 pts"],["Same test","240 s"]],
      hint:"Consider the derivative of a noisy measurement and what the travel metric actually counts.",
      steps:["The measurement noise changes the filtered slope, so D can move even without a tank change.",
        "Command travel more than doubles. Increased margin alone cannot settle the comparison.",
        "Compare error and independent actuator behavior. Commanded movement alone does not measure physical wear."],
      why:"Would P setpoint weighting remove this measured noise?",
      transfer:"No. Weighting changes the reference path. Measurement noise still enters feedback."
    }
  ]);

  const bank = Object.fromEntries(families.map(item=>[item.id,item]));
  if (typeof module === "object" && module.exports) module.exports = bank;
  else root.PracticeBank = bank;
})(globalThis);
