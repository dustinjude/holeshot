// The shed behind his dock: the wall with an outline for every part, what he owns, what one costs, and putting it on. What a part does is in core/parts.ts.
import { type Bay } from './bay.ts';

export class Shop {
  private bay: Bay;
  constructor(bay: Bay) { this.bay = bay; void this.bay; }
}
