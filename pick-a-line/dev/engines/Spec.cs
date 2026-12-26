using System;using System.Collections.Generic;using System.Globalization;using System.Linq;
using Nexstead.EngineBench;using Nexstead.EngineBench.Dense;using Nexstead.EngineBench.Design;using Nexstead.EngineBench.Simulation;using U=Nexstead.EngineBench.Design.ScriptUnits;
/* just enough JSON for an engine's spec, so the phone doesn't have to carry a whole library for it */
public sealed class J{public readonly Dictionary<string,object> o=new();
 public static J Of(string s){int i=0;return(J)Val(s,ref i);}
 static void Ws(string s,ref int i){while(i<s.Length&&s[i]<=' ')i++;}
 static object Val(string s,ref int i){Ws(s,ref i);char c=s[i];if(c=='{'){var r=new J();i++;Ws(s,ref i);if(s[i]=='}'){i++;return r;}while(true){Ws(s,ref i);string k=Text(s,ref i);Ws(s,ref i);i++;r.o[k]=Val(s,ref i);Ws(s,ref i);if(s[i++]=='}')return r;}}
  if(c=='['){var l=new List<object>();i++;Ws(s,ref i);if(s[i]==']'){i++;return l;}while(true){l.Add(Val(s,ref i));Ws(s,ref i);if(s[i++]==']')return l;}}
  if(c=='"')return Text(s,ref i);if(c=='t'){i+=4;return true;}if(c=='f'){i+=5;return false;}if(c=='n'){i+=4;return null;}int a=i;while(i<s.Length&&"+-.0123456789eE".IndexOf(s[i])>=0)i++;return double.Parse(s.AsSpan(a,i-a),NumberStyles.Float,CultureInfo.InvariantCulture);}
 static string Text(string s,ref int i){var b=new System.Text.StringBuilder();i++;while(s[i]!='"'){if(s[i]=='\\'){i++;char c=s[i++];if(c=='u'){b.Append((char)Convert.ToInt32(s.Substring(i,4),16));i+=4;}else b.Append(c=='n'?'\n':c);}else b.Append(s[i++]);}i++;return b.ToString();}
}
/* a spec in plain shop terms to the simulator's own design */
public static class Spec{
 public static double D(J e,string k,double d)=>e.o.TryGetValue(k,out var v)&&v is double x?x:d;
 static object Sub(J e,string k)=>e.o.TryGetValue(k,out var v)?v:null;
 public static string Str(J e,string k,string d=null)=>e.o.TryGetValue(k,out var v)&&v is string s?s:d;public static bool Yes(J e,string k)=>e.o.TryGetValue(k,out var v)&&v is true;
 static double[] Arr(object e){var l=(List<object>)e;var r=new double[l.Count];for(int i=0;i<r.Length;i++)r[i]=(double)l[i];return r;}
 public static readonly double[] InFlow={0,25,75,100,130,180,190,220,240,250,260,260,260,255,250},ExFlow={0,25,50,75,100,125,160,175,180,190,200,205,210,210,210};
 /* a spec in plain shop terms (mm, degrees at fifty thou, cfm a port, compression) to the simulator's design */
 public static EngineDesign Make(J e,double fuelK=1){
  var d=new EngineDesign{name=Str(e,"name","engine")};string lay=Str(e,"layout","I");int n=(int)D(e,"cyl",4);
  d.bankAngle=D(e,"angle",90);d.Reshape(lay=="I"?EngineLayout.Inline:lay=="F"?EngineLayout.Flat:EngineLayout.V,n);if(e.o.ContainsKey("mirror"))d.banksMirrored=Yes(e,"mirror");
  double bore=D(e,"bore",90)*U.mm,stroke=D(e,"stroke",80)*U.mm,rod=D(e,"rod",D(e,"stroke",80)*1.7)*U.mm,A=Math.PI/4*bore*bore,Vd=A*stroke;
  d.bore=bore;d.stroke=stroke;d.rodLength=rod;d.compressionHeight=.36*bore;d.pistonMass=D(e,"piston",480*Math.Pow(bore/.0965,2.6))*U.g;d.rodMass=D(e,"rodMass",560*Math.Pow(bore/.0965,2.2))*U.g;d.rodMomentOfInertia=ScriptFunctions.RodMomentOfInertia(d.rodMass,rod);
  double L=Vd*n/U.L;d.crankMass=D(e,"crank",6+3.2*L);d.flywheelMass=D(e,"fly",7+1.2*L);d.crankMomentOfInertia=D(e,"inertia",.035*L+.02*Math.Sqrt(L));d.crankFrictionTorque=D(e,"friction",(1.6+1.55*L))*U.lb_ft;
  d.redline=D(e,"redline",6000);d.starterSpeed=D(e,"starter",200);d.starterTorque=D(e,"starterTorque",300+80*L)*U.lb_ft;d.simulationFrequency=D(e,"hz",10000);d.highFrequencyGain=D(e,"bright",.01);d.noise=D(e,"noise",1);d.jitter=D(e,"jitter",.4);
  if(Sub(e,"order")is{}o)d.firingOrder=Arr(o).Select(x=>(int)x).ToArray();if(e.o.ContainsKey("split"))d.splitPins=Yes(e,"split");if(Sub(e,"firing")is{}fa)d.firingAngles=Arr(fa);
  // the head: chamber from the compression ratio, ports from what they flow at half an inch
  double fk=D(e,"flowK",1),cr=D(e,"cr",9),fi=D(e,"cfm",180)*fk,fe=D(e,"cfmEx",D(e,"cfm",180)*.72)*fk,ls=D(e,"liftScale",1);var h=new HeadDesign{chamberVolume=Vd/(cr-1)*D(e,"cc",1),intakeRunnerVolume=D(e,"runnerCc",.32*Vd/U.cc)*U.cc,exhaustRunnerVolume=D(e,"exRunnerCc",.17*Vd/U.cc)*U.cc};
  h.intakeRunnerCrossSectionArea=D(e,"runnerCm2",fi/fk/11.5)*U.cm2;h.exhaustRunnerCrossSectionArea=D(e,"exRunnerCm2",fe/fk/9.5)*U.cm2;h.flowSmoothing=50*ls;
  h.intakeFlow=InFlow.Select((q,i)=>new FlowSample(50*i*ls,q*fi/260)).ToArray();h.exhaustFlow=ExFlow.Select((q,i)=>new FlowSample(50*i*ls,q*fe/200)).ToArray();d.heads=new[]{h};
  var cam=(J)Sub(e,"cam");d.camshaft.intakeLobe=new LobeDesign{durationAt50Thou=D(cam,"in",200),lift=D(cam,"lift",430)*U.thou,gamma=D(cam,"g",.85)};d.camshaft.exhaustLobe=new LobeDesign{durationAt50Thou=D(cam,"ex",D(cam,"in",200)+6),lift=D(cam,"liftEx",D(cam,"lift",430))*U.thou,gamma=D(cam,"g",.85)};
  d.camshaft.intakeLobeCenter=D(cam,"lsa",112);d.camshaft.exhaustLobeCenter=D(cam,"lsaEx",D(cam,"lsa",112)+2);d.camshaft.advance=D(cam,"adv",0);
  var it=(J)Sub(e,"intake");double carb=(it is{}i0?D(i0,"cfm",150*L):150*L)*fk;d.intakes=new[]{new IntakeDesign{plenumVolume=(it is{}i1?D(i1,"plenum",.55*L):.55*L)*U.L,plenumCrossSectionArea=(it is{}i2?D(i2,"area",60+8*L):60+8*L)*U.cm2,intakeFlowRate=carb,runnerFlowRate=it is{}i3?D(i3,"runner",fi*1.25):fi*1.25,runnerLength=(it is{}i4?D(i4,"len",8):8)*U.inch,idleFlowRate=it is{}i5?D(i5,"idle",0):0,idleThrottlePlatePosition=it is{}i6?D(i6,"plate",.985):.985,velocityDecay=it is{}i7?D(i7,"decay",.4):.4}};
  d.throttle.gamma=D(e,"gamma",2);
  var x=(J)Sub(e,"exhaust");int sys=(int)D(x,"pipes",1);d.exhausts=Enumerable.Range(0,sys).Select(k=>{double r=D(x,"collector",2.25)*.5*U.inch;var f=ExhaustFilters.All.First(q=>q.AssetName.EndsWith(Str(x,"filter","stock")));return new ExhaustDesign{length=D(x,"length",2.6)+k*D(x,"offset",.12),collectorCrossSectionArea=ScriptFunctions.CircleArea(r),outletFlowRate=D(x,"cfm",120*L)*(sys==1?1:.6)*Math.Max(1,fk),primaryFlowRate=D(x,"primary",fe*1.35),primaryTubeLength=D(x,"tube",18)*U.inch,velocityDecay=D(x,"decay",.5),audioVolume=D(x,"volume",1),impulseResponse=f.response.file,impulseResponseVolume=f.response.volume};}).ToArray();
  double[] pl=Sub(x,"headers")is{}hh?Arr(hh):null,att=Sub(x,"loud")is{}lo?Arr(lo):null;for(int c=0;c<n;c++){var cs=d.cylinderSettings[c];cs.blowby=D(e,"blowby",.1);cs.headerPrimaryLength=(pl!=null?pl[c%pl.Length]:10)*U.inch;cs.soundAttenuation=att!=null?att[c%att.Length]:1;cs.exhaust=sys==1?0:c/(n/2)%sys;cs.intake=0;}
  var ig=Sub(e,"spark");d.ignition=new IgnitionDesign{revLimit=D(e,"redline",6000)*1.09,limiterDuration=.08,timingSmoothing=1000,timingCurve=(ig is List<object> g0?g0.Select(q=>{var a=Arr(q);return new TimingSample(a[0],a[1]);}).ToArray():new[]{new TimingSample(0,12),new TimingSample(1000,14),new TimingSample(2000,24),new TimingSample(3000,31),new TimingSample(5000,35)})};
  if(Sub(e,"fuel")is J F){d.fuel.molecularAfr=D(F,"afr",12.5);d.fuel.maxBurningEfficiency=D(F,"eff",.8);d.fuel.burningEfficiencyRandomness=D(F,"rand",.5);d.fuel.lowEfficiencyAttenuation=D(F,"low",.6);d.fuel.maxTurbulenceEffect=D(F,"turb",2);d.fuel.maxDilutionEffect=D(F,"dil",10);d.fuel.energyDensity=D(F,"kJ",48.1)*U.kJ/U.g;if(Sub(F,"flame")is List<object> fl){d.fuel.turbulenceToFlameSpeedRatio=fl.Select(q=>{var a=Arr(q);return new CurveSample(a[0],a[1]);}).ToArray();d.fuel.turbulenceSmoothing=5;}}
  d.fuel.energyDensity*=fuelK;d.intakes[0].molecularAfr=d.fuel.molecularAfr;
  if(Sub(e,"turbo")is J T){var k=Str(T,"kind","turbo");var f=ForcedInductionDesign.Defaults(k=="roots"?ForcedInductionKind.Roots:k=="screw"?ForcedInductionKind.TwinScrew:k=="centrifugal"?ForcedInductionKind.Centrifugal:ForcedInductionKind.Turbocharger);
   f.boost=D(T,"psi",10)*6894.76;f.compressorDiameter=D(T,"wheel",55)*U.mm;f.compressorFlow=D(T,"flow",.2);f.turbineAr=D(T,"ar",.6);f.inertia=D(T,"inertia",.00003);f.intercoolerEffectiveness=D(T,"cool",.6);f.chargeVolume=D(T,"volume",5)*U.L;f.whistlePitch=D(T,"pitch",1);f.driveRatio=D(T,"drive",2);f.displacement=D(T,"litres",1.5)*U.L;if(D(T,"twin",0)>0)f.arrangement=ForcedInduction.Arrangement.Twin;f.blowoffValve=D(T,"bov",0)>0;d.forcedInduction=f;}
  return d;}
}
