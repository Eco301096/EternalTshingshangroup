import { DurableObject } from 'cloudflare:workers';
import { budgetStore } from './budget.mjs';
import { createGateway } from './gateway.mjs';

export class DayBudget extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);
    this.db=budgetStore(ctx.storage);
    ctx.blockConcurrencyWhile(async()=>{
      const expires=Date.parse(ctx.id.name+'T00:00:00Z')+26*3600000;
      if(!await ctx.storage.getAlarm())await ctx.storage.setAlarm(expires);
    });
  }
  burst(network,minute){return this.db.burst(network,minute);}
  quota(...args){return this.db.quota(...args);}
  settle(...args){return this.db.settle(...args);}
  hit(){this.db.hit();}
  async alarm(){await this.ctx.storage.deleteAll();}
}
export default {fetch:createGateway()};
