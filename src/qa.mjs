import assert from 'node:assert/strict'
import {fk,ik,home,legal,demo,motion,lerp,jointLimits} from './kin.js'
let max=0,errorAngle=0
const program=demo()
for(let k=0;k<=1840;k++){
 let key=motion(program,k*.01)
 assert.ok(legal(key.q))
 const {cart,p,s}=fk(key.q)
 const q=ik(cart,key.q)
 assert.ok(q)
 const r=fk(q)
 max=Math.max(max,p.distanceTo(r.p)*1000)
 errorAngle=Math.max(errorAngle,s.angleTo(r.s))
 assert.ok(r.p.distanceTo(p)<1e-6)
}
console.log('Demo 1841 tests, max err mm, rad',max,errorAngle)
let seed=1233
const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
let n=0
for(let i=0;i<4000;i++){
 const q=jointLimits.map(([l,h])=>l+(h-l)*rand())
 if(!legal(q))continue
 const {cart,p,s}=fk(q)
 const q2=ik(cart,q)
 assert.ok(q2,JSON.stringify({q,cart}))
 const target=fk(q2)
 assert.ok(p.distanceTo(target.p)<.000001)
 assert.ok(s.angleTo(target.s)<.00001)
 n++
}
console.log(n, 'valid random configurations')

