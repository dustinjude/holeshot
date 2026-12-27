// The bands of colour on the posts: whoever was first through there last wears it. View.bands says where.
import * as THREE from 'three';
import { type Part } from './stage.ts';

export function makeBands(): Part { return { name: 'bands', object: new THREE.Group(), update() { /* still to come */ } }; }
