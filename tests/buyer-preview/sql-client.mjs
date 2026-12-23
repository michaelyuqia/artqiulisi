// Local browser harness only. Dummy identity and presentation image. Real SQL RPCs.
import {bridge} from './bridge.mjs'
import {buyer,storage,rpc} from './sql-adapter.mjs'
bridge(buyer,{storage,rpc:rpc('studio')},'Loopback only · PGlite · Simulated identity & image')
