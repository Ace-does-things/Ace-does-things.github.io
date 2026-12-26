"""One line of the simulator needs help before it's built. python3 patch.py /path/to/engine-sim-unity
A cylinder lying dead flat with its rod dead straight asks for the arc cosine of 1.0000000000000002, which isn't a number, and then nothing in the engine is.
About one flat engine in five came out that way, depending on how its bore and stroke happened to round."""
import pathlib,sys
p=pathlib.Path(sys.argv[1])/'Packages/com.nexstead.enginebench/Runtime/Simulation/PistonEngineSimulator.cs';s=p.read_text();a='Math.Acos((e_x - p_x) / rod.GetLength())'
if a in s:p.write_text(s.replace(a,'Math.Acos(Math.Max(-1.0, Math.Min(1.0, (e_x - p_x) / rod.GetLength())))'));print('patched')
else:print('already patched' if 'Math.Min(1.0, (e_x - p_x)' in s else 'the line moved: look for PlaceCylinder')
