using System;using System.Collections.Generic;using System.Diagnostics;using System.IO;using System.Linq;using System.Text.Json;
using Nexstead.EngineBench;using Nexstead.EngineBench.Dense;using Nexstead.EngineBench.Design;using Nexstead.EngineBench.Simulation;
/* Runs an engine on a dyno that holds it at any speed.
     dyno   engines.json [ids]           what it makes, all the way up
     tune   engines.json [ids]           turns two dials until it makes the torque the real one makes, where the real one makes it, then sets the idle, and writes it back
     record engines.json OUTDIR [ids]    every speed, foot off, part way and down, with the crank's position written down beside the sound */
static unsafe class Record{
 static double D(J e,string k,double d)=>Spec.D(e,k,d);static readonly short[] Straight={32767,0,0,0};
 static readonly System.Reflection.FieldInfo DF=typeof(EngineSoundGenerator).GetField("dense",System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Instance);
 static List<float> steps;static double lastP;
 // the simulator's own block, plus a note of where the crank is and what the cylinders and the plenum are doing
 static int Block(DenseEngine* e,EngineSoundGenerator.Controls* c,int n,short* o,float* f,short* m){SimulatorOps.ApplyControls(e,c);var y=&e->synthesizer;SynthOps.SetInputSampleRate(y,e->simulator.simulationFrequency);
  for(int i=0;i<n;i++){SimulatorOps.SimulateStep(e);if(steps!=null){double p=0;for(int k=0;k<e->parts.cylinderCount;k++)p+=PartsOps.ChamberPressure(e,k);steps.Add((float)PartsOps.CrankCycleAngle(e,0));steps.Add((float)((p-lastP)*1e-5));steps.Add((float)(PartsOps.IntakePressure(e,0)*1e-5));lastP=p;}}
  SynthOps.EndInputBlock(y);if(SynthOps.GetInputSize(y)>0)SynthOps.RenderAudio(y);int k2=SynthOps.GetOutputSize(y);SynthOps.ReadAudioOutput(y,k2,o,f,m);return k2;}
 sealed class Run:IDisposable{public EngineSoundGenerator g;public EngineSoundGenerator.Controls c;public float[] b;public double dt,kJ;public bool diesel;
  public Run(J e,ulong seed){var d=Spec.Make(e,1);var pr=EngineGenerator.Problems(d);if(pr.Count>0)throw new Exception(string.Join(" ",pr));diesel=Spec.Yes(e,"diesel");g=new EngineSoundGenerator(EngineBuilder.Build(EngineGenerator.Describe(d)),_=>Straight,seed,denseRenderer:Block,volume:1f);b=new float[g.MaxBlockSamples+8];dt=(double)g.StepsPerBlock/g.SimulationFrequency;kJ=E->parts.fuel.energyDensity;E->synthesizer.audioParameters.convolution=0;// the exhaust goes on afterward
   c=new EngineSoundGenerator.Controls{ignition=false,speedControl=1,starter=true};for(double t=0;t<.12;t+=dt)g.RenderBlock(c,b,0);c.dynoEnabled=c.dynoHold=true;c.dynoSpeed=500*Math.PI/30;for(double t=0;t<.14;t+=dt)g.RenderBlock(c,b,0);c.starter=false;c.ignition=true;}
  public DenseEngine* E=>((DenseCore)DF.GetValue(g)).Engine;
  public double Torque(){double s=0;var e=E;for(int i=0;i<Simulator.DynoTorqueSamples;i++)s+=e->simulator.dynoTorqueSamples[i];return s/Simulator.DynoTorqueSamples/1.35582;}
  public void Plate(double p){for(int i=0;i<E->parts.intakeCount;i++)E->parts.intakes[i].idleThrottlePlatePosition=p;}
  public void Hold(double rpm)=>c.dynoSpeed=rpm*Math.PI/30;
  public void Go(double secs){for(double t=0;t<secs;t+=dt)g.RenderBlock(c,b,0);}
  public double Avg(double secs){double s=0;int k=0;for(double t=0;t<secs;t+=dt){g.RenderBlock(c,b,0);s+=Torque();k++;}return s/k;}
  // the pedal: throttle on a gas engine, fuel on a diesel
  public void Pedal(double p){if(diesel){c.speedControl=1;E->parts.fuel.energyDensity=kJ*p;}else c.speedControl=p;}
  public void Dispose()=>g.Dispose();}
 static object Plain(object v)=>v is J j?j.o.ToDictionary(p=>p.Key,p=>Plain(p.Value)):v is List<object> l?l.Select(Plain).ToList():v;
 static J In(J e,string k){if(!(e.o.TryGetValue(k,out var v)&&v is J j))e.o[k]=j=new J();return j;}
 static void Tune(J e){string id=Spec.Str(e,"id");bool di=Spec.Yes(e,"diesel"),turbo=e.o.ContainsKey("turbo");var fuel=In(e,"fuel");double eff=D(fuel,"eff",.52),fk=D(e,"flowK",1.15),tq=D(e,"tq",200),tr=D(e,"tqRpm",3000),hp=D(e,"hp",150),hr=D(e,"hpRpm",4500),want=hp*5252/hr/tq,best=9,bE=eff,bF=fk,b1=0,b2=0,boost=0,px=0,py=0,pe=0,pa=0;
  for(int i=0;i<9;i++){fuel.o["eff"]=eff;e.o["flowK"]=fk;double a,b;using(var r=new Run(e,1)){r.Pedal(1);r.Hold(tr);r.Go(turbo?1.6:.6);a=r.Avg(.4);r.Hold(hr);r.Go(.6);b=r.Avg(.4);boost=r.g.ForcedInduction.boostKpa/6.89476;}
   double err=Math.Abs(Math.Log(Math.Max(.05,a/tq)))+Math.Abs(Math.Log(Math.Max(.05,b/(tq*want))));if(err<best){best=err;bE=eff;bF=fk;b1=a;b2=b;}if(err<.035)break;
   double ratio=Math.Max(.1,b/Math.Max(1,a)),lx=Math.Log(fk),ly=Math.Log(ratio/want),sl=i>0&&Math.Abs(lx-px)>.01?Math.Clamp((ly-py)/(lx-px),.6,5):1.7;px=lx;py=ly;fk=Math.Clamp(Math.Exp(lx-Math.Clamp(ly/sl,-.6,.6)),.35,3.2);
   double e1=eff;eff=i>0&&Math.Abs(eff-pe)>.004&&(a-pa)/(eff-pe)>tq*.3?eff+Math.Clamp((tq-a)*(eff-pe)/(a-pa),-.12,.12):eff*Math.Pow(tq/Math.Max(20,a),.6);eff=Math.Clamp(eff,.16,1.35);pe=e1;pa=a;}
  fuel.o["eff"]=bE;e.o["flowK"]=bF;string how;using(var r=new Run(e,1)){r.Hold(D(e,"idle",700));if(di){double lo=0,hi=.6;for(int i=0;i<8;i++){double m=(lo+hi)/2;r.Pedal(m);r.Go(.4);if(r.Avg(.8)>3)hi=m;else lo=m;}e.o["idleFuel"]=(lo+hi)/2;how=$"idle fuel {(lo+hi)/2:0.000}";}
   else{r.Pedal(0);double lo=.90,hi=.9998;for(int i=0;i<9;i++){double m=1-Math.Sqrt((1-lo)*(1-hi));r.Plate(m);r.Go(.45);if(r.Avg(.8)>2)lo=m;else hi=m;}double p=1-Math.Sqrt((1-lo)*(1-hi));In(e,"intake").o["plate"]=p;how=$"plate {p:0.0000}";}}
  Console.WriteLine($"{id,-9} eff {bE:0.000} flow {bF:0.00} | {b1:0} lb-ft @ {tr:0} (want {tq:0}), {b2*hr/5252:0} hp @ {hr:0} (want {hp:0}) | {how} {(boost>.3?$"boost {boost:0.0}":"")}");}
 static void Bytes(string path,List<float> v){var b=new byte[v.Count*4];Buffer.BlockCopy(v.ToArray(),0,b,0,b.Length);File.WriteAllBytes(path,b);}
 static void Cells(J e,string dir){string id=Spec.Str(e,"id");Directory.CreateDirectory(dir);var sw=Stopwatch.StartNew();using var r=new Run(e,7);var E_=r.E;double idle=D(e,"idle",700),red=D(e,"redline",5000);int n=(int)Math.Round(Math.Log(red/idle)/Math.Log(1.335))+1;var meta=new List<object>();bool turbo=e.o.ContainsKey("turbo");
  void Rec(int s,int l,double rpm,double pedal,double settle){r.Pedal(pedal);r.Go(settle);double cyc=120/rpm;var lv=&E_->synthesizer.leveler;lv->p_minLevel=0;lv->p_maxLevel=1e9f;double pk=0;for(double t=0;t<Math.Max(.25,2.2*cyc);t+=r.dt){r.Go(r.dt*.5);pk=Math.Max(pk,lv->peak);}float K=(float)(19000/Math.Max(1e-9,pk));lv->p_minLevel=lv->p_maxLevel=K;r.Go(.05);
   double secs=Math.Max(1.0,11*cyc)+2.2*cyc;var au=new List<float>();var fi=new List<float>();var a=new float[r.g.MaxBlockSamples+8];var b=new float[r.g.MaxBlockSamples+8];steps=new();double T=0;int k=0;for(double t=0;t<secs;t+=r.dt){int c=r.g.RenderBlock(r.c,a,b,0);for(int i=0;i<c;i++){au.Add(a[i]);fi.Add(b[i]);}T+=r.Torque();k++;}
   string f=$"{id}-{s}-{l}";Bytes(Path.Combine(dir,f+".au"),au);if(turbo)Bytes(Path.Combine(dir,f+".fi"),fi);Bytes(Path.Combine(dir,f+".st"),steps);steps=null;meta.Add(new{s,l,rpm,pedal,torque=T/k,gain=(double)K,boost=r.g.ForcedInduction.boostKpa/6.89476});}
  for(int s=0;s<n;s++){double rpm=idle*Math.Pow(red/idle,s/(n-1.0));r.Hold(rpm);double lo,mid=0;
   if(r.diesel){r.Pedal(1);r.Go(turbo?1.3:.5);double T1=r.Avg(.35);r.Pedal(.3);r.Go(.5);double T0=r.Avg(.35),sl=(T1-T0)/.7;lo=s==0?D(e,"idleFuel",.15):Math.Clamp(.3-T0/sl,.03,.4);mid=Math.Clamp(lo+.36*(1-lo),.1,.7);}
   else{r.Pedal(1);r.Go(turbo?1.3:.4);double T1=r.Avg(.35),a=0,b=.9;for(int i=0;i<5;i++){mid=(a+b)/2;r.Pedal(mid);r.Go(.3);if(r.Avg(.3)>T1*.34)b=mid;else a=mid;}lo=0;mid=(a+b)/2;}
   Rec(s,0,rpm,lo,.7);Rec(s,1,rpm,mid,.5);Rec(s,2,rpm,1,turbo?1.4:.5);}
  File.WriteAllText(Path.Combine(dir,id+".json"),JsonSerializer.Serialize(new{id,name=Spec.Str(e,"name"),cyl=(int)D(e,"cyl",4),r.diesel,hz=r.g.SimulationFrequency,n,idle,red,cells=meta}));Console.WriteLine($"{id}: {n} speeds, {sw.Elapsed.TotalSeconds:0} s");}
 static void Main(string[] a){var all=((List<object>)J.Of("{\"l\":"+File.ReadAllText(a[1])+"}").o["l"]).Cast<J>().ToList();int at=a[0]=="record"?3:2;var pick=a.Length>at?a[at].Split(','):null;var use=all.Where(e=>pick==null||pick.Contains(Spec.Str(e,"id"))).ToList();
  if(a[0]=="record"){foreach(var e in use)Cells(e,a[2]);return;}
  if(a[0]=="tune"){foreach(var e in use)Tune(e);File.WriteAllText(a[1],"[\n"+string.Join(",\n",all.Select(e=>JsonSerializer.Serialize(Plain(e))))+"\n]\n");return;}
  foreach(var e in use){using var r=new Run(e,1);r.Pedal(1);double red=D(e,"redline",5000),hp=0,hr=0,tq=0,tr=0;var pts=new List<string>();r.Hold(1000);r.Go(.8);for(double v=1000;v<=red+1;v+=red>5200?800:500){r.Hold(v);r.Go(e.o.ContainsKey("turbo")?1.4:.45);double T=r.Avg(.35),H=T*v/5252;if(H>hp){hp=H;hr=v;}if(T>tq){tq=T;tr=v;}pts.Add($"{T:0}");}Console.WriteLine($"{Spec.Str(e,"id"),-9} {hp:0} hp @ {hr:0} (want {D(e,"hp",0):0} @ {D(e,"hpRpm",0):0}), {tq:0} lb-ft @ {tr:0} (want {D(e,"tq",0):0} @ {D(e,"tqRpm",0):0}) | {string.Join(" ",pts)}");}}
}
