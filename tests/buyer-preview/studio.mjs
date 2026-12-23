import {rehearsal} from './studio-shell.mjs'
import {fixture} from './fixture.mjs'
import {sampleOwner} from './sample-owner.mjs'
const buyer=fixture(),owner=sampleOwner(buyer)
rehearsal(buyer,owner,true)
