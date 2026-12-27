#!/bin/bash
# Compiles the water to WebAssembly. Needs clang and wasm-ld; the result is committed, so nobody else does.
cd "$(dirname "$0")" && clang --target=wasm32 -O3 -msimd128 -fno-builtin -nostdlib -Wl,--no-entry -Wl,--export-dynamic -Wl,--export=__heap_base -Wl,-z,stack-size=16384 -o ../public/sea.wasm sea.c && ls -la ../public/sea.wasm
