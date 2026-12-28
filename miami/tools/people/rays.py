# Rays against triangles, with the small C++ helper of the riders (tools/skis/bvh.cpp). It is built into the work folder the first time.
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "skis"))
if not os.path.exists("libbvh.so"):
    subprocess.run(["g++", "-O3", "-march=native", "-shared", "-fPIC", "-fopenmp", "-o", "libbvh.so", os.path.join(HERE, "..", "skis", "bvh.cpp")], check=True)
from bake import ao, cast, init  # noqa: E402,F401
