using System;using System.Runtime.InteropServices;using System.Runtime.InteropServices.JavaScript;
using Nexstead.EngineBench;using Nexstead.EngineBench.Dense;using Nexstead.EngineBench.Design;using Nexstead.EngineBench.Simulation;
/* The simulator, the way the phone uses it: hand it an engine, hold it at a speed, read its torque, record it. bench.js in sim/ is what calls this */
public static unsafe partial class Mill{
 static EngineSoundGenerator g;static EngineSoundGenerator.Controls c;static double dt,kJ,peak;static bool diesel;static float[] b,f;static DenseEngine* E;static readonly short[] Straight={32767,0,0,0};
 static readonly System.Reflection.FieldInfo DF=typeof(EngineSoundGenerator).GetField("dense",System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Instance);
 // what's being written down, and how much of it
 static float[] au=new float[1<<18],fi=new float[1<<18],st=new float[1<<18];static int na,ns;static bool rec;
 static int Block(DenseEngine* e,EngineSoundGenerator.Controls* k,int n,short* o,float* w,short* m){SimulatorOps.ApplyControls(e,k);var y=&e->synthesizer;SynthOps.SetInputSampleRate(y,e->simulator.simulationFrequency);int cyl=e->parts.cylinderCount;
  for(int i=0;i<n;i++){SimulatorOps.SimulateStep(e);for(int q=0;q<cyl;q++){double p=PartsOps.ChamberPressure(e,q);if(p>peak)peak=p;}if(rec&&ns+2<=st.Length){st[ns++]=(float)PartsOps.CrankCycleAngle(e,0);st[ns++]=(float)(PartsOps.IntakePressure(e,0)*1e-5);}}
  SynthOps.EndInputBlock(y);if(SynthOps.GetInputSize(y)>0)SynthOps.RenderAudio(y);int k2=SynthOps.GetOutputSize(y);SynthOps.ReadAudioOutput(y,k2,o,w,m);return k2;}
 [JSExport] public static string Load(string spec){try{g?.Dispose();g=null;var e=J.Of(spec);var d=Spec.Make(e,1);var pr=EngineGenerator.Problems(d);if(pr.Count>0)return string.Join(" ",pr);diesel=Spec.Yes(e,"diesel");g=new EngineSoundGenerator(EngineBuilder.Build(EngineGenerator.Describe(d)),_=>Straight,7,denseRenderer:Block,volume:1f);b=new float[g.MaxBlockSamples+8];f=new float[g.MaxBlockSamples+8];dt=(double)g.StepsPerBlock/g.SimulationFrequency;E=((DenseCore)DF.GetValue(g)).Engine;kJ=E->parts.fuel.energyDensity;E->synthesizer.audioParameters.convolution=0;
   // spin it up with the spark off. A big twin lit while it's barely turning kicks back, and then runs happily in reverse
   c=new EngineSoundGenerator.Controls{ignition=false,speedControl=1,starter=true};for(double t=0;t<.12;t+=dt)g.RenderBlock(c,b,0);c.dynoEnabled=c.dynoHold=true;c.dynoSpeed=500*Math.PI/30;for(double t=0;t<.14;t+=dt)g.RenderBlock(c,b,0);c.starter=false;c.ignition=true;return g.Rpm<20?"It won’t turn over.":"";}catch(Exception x){return x.Message;}}
 static double Torque(){double s=0;for(int i=0;i<Simulator.DynoTorqueSamples;i++)s+=E->simulator.dynoTorqueSamples[i];return s/Simulator.DynoTorqueSamples/1.35582;}
 static void Set(double rpm,double pedal){c.dynoSpeed=rpm*Math.PI/30;if(diesel){c.speedControl=1;E->parts.fuel.energyDensity=kJ*pedal;}else c.speedControl=pedal;}
 // hold it there for a bit, then say what it's making, in lb-ft
 [JSExport] public static double Hold(double rpm,double pedal,double settle,double avg){Set(rpm,pedal);for(double t=0;t<settle;t+=dt)g.RenderBlock(c,b,0);peak=0;double s=0;int k=0;for(double t=0;t<avg;t+=dt){g.RenderBlock(c,b,0);s+=Torque();k++;}return k>0?s/k:0;}
 [JSExport] public static double Peak()=>peak/6894.76-14.7;
 [JSExport] public static double Boost()=>g.ForcedInduction.boostKpa/6.89476;
 [JSExport] public static double Whine()=>g.ForcedInduction.toneHz;
 [JSExport] public static int Hz()=>g.SimulationFrequency;
 // how far the throttle has to be shut for it to tick over on its own
 [JSExport] public static void Plate(double p){for(int i=0;i<E->parts.intakeCount;i++)E->parts.intakes[i].idleThrottlePlatePosition=p;}
 /* write down secs of it at this speed and pedal. Gives back how loud it was: divide by this and every recording is at its true level */
 [JSExport] public static double Record(double rpm,double pedal,double settle,double secs){Set(rpm,pedal);for(double t=0;t<settle;t+=dt)g.RenderBlock(c,b,0);var lv=&E->synthesizer.leveler;lv->p_minLevel=0;lv->p_maxLevel=1e9f;double pk=0;for(double t=0;t<Math.Max(.12,250/rpm);t+=dt){g.RenderBlock(c,b,0);pk=Math.Max(pk,lv->peak);}
  float K=(float)(17000/Math.Max(1e-9,pk));lv->p_minLevel=lv->p_maxLevel=K;for(double t=0;t<.02;t+=dt)g.RenderBlock(c,b,0);na=ns=0;rec=true;for(double t=0;t<secs&&na+b.Length<au.Length;t+=dt){int n=g.RenderBlock(c,b,f,0);Array.Copy(b,0,au,na,n);Array.Copy(f,0,fi,na,n);na+=n;}rec=false;return K;}
 static byte[] Bytes(float[] v,int n)=>MemoryMarshal.AsBytes(v.AsSpan(0,n)).ToArray();
 [JSExport] public static byte[] Audio()=>Bytes(au,na);
 [JSExport] public static byte[] Blower()=>Bytes(fi,na);
 [JSExport] public static byte[] Crank()=>Bytes(st,ns);
 public static void Main(){}
}
