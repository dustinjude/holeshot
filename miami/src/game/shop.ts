// The shed behind his dock: the wall with an outline for every part, what he owns, what one costs, and putting it on. What a part does is in core/parts.ts.
import { type Bay } from './bay.ts';
import { type Play, type Script } from './script.ts';

export class Shop {
  private bay: Bay;
  constructor(bay: Bay) { this.bay = bay; void this.bay; }
  /** The wall, with these outlines only or with all of them, until something was put on or he goes. Gives what was put on, '' for nothing. */
  *wall(_s: Script, _only?: string[]): Play<string> { return ''; }
}
