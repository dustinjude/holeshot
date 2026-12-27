// Everything thrown up by the skis and boats, and the drops on the lens. For now nothing.
import * as THREE from 'three';
import { type Part } from './stage.ts';
import { type Sea } from '../core/sea.ts';
import { type World } from '../core/world.ts';
export function makeSpray(sea: Sea, world: World): Part { void sea; void world; return { name: 'spray', object: new THREE.Group(), update() { } }; }
