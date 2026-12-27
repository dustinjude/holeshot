// Everybody who is not riding: on decks and docks, on foot, in the water. View.people says who, where and what they do.
import * as THREE from 'three';
import { type Part } from './stage.ts';

export function makePeople(): Part { return { name: 'people', object: new THREE.Group(), update() { /* still to come */ } }; }
