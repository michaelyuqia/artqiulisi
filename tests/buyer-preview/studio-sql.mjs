import {rehearsal} from './studio-shell.mjs'
import {buyer,storage,rpc} from './sql-adapter.mjs'
buyer.team=['user1@example.invalid']
buyer.switchOwner=()=>{}
rehearsal(buyer,{storage,rpc:rpc('studio')},false)
