// Palms, mangroves, hedges and the houses along the private islands. For now nothing.
import * as THREE from 'three';
import { type Part } from './stage.ts';
import { type World } from '../core/world.ts';
export function makeGreen(world: World): Part { void world; return { name: 'green', object: new THREE.Group(), update() { } }; }
