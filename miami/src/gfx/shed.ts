// His dock: the lift, and the open shed behind it with a bench, one lamp, and the outlines of his parts painted on the wall.
import * as THREE from 'three';
import { type World } from '../core/world.ts';
import { type Part } from './stage.ts';

export function makeShed(_world: World): Part { return { name: 'shed', object: new THREE.Group(), update() { /* still to come */ } }; }
