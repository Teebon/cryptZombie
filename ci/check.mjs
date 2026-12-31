import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const compiler=resolve(process.argv[2])
assert.equal(createHash('sha256').update(readFileSync(compiler)).digest('hex'),'357adb49bb74c9eabaa034db28f96b4105def2b052c7795db8e30ad9a34cc551')
const c=createRequire(import.meta.url)(compiler)
assert.match(c.cwrap("version","string",[])(),/^0\.4\.26\+commit\.4563c3fc/)
const content=readFileSync("lesson-1/chapter11/Contract.sol","utf8")
const input={language:'Solidity',sources:{'src.sol':{content}},settings:{outputSelection:{'*':{'':['ast'],'*':['abi']}}}}
const x=JSON.parse(c.cwrap("compileStandard","string",["string","number"])(JSON.stringify(input),0))
const issues=x.errors??[]
assert.equal(issues.filter(i=>i.severity==='error').length,0,'compile error')
const known=['Invoking events without "emit" prefix is deprecated.', 'This function only accepts a single "bytes" argument. Please use "abi.encodePacked(...)" or a similar function to encode the data.', 'The provided argument of type string memory is not implicitly convertible to expected type bytes memory.']
for(const i of issues) {
  assert.equal(i.severity,'warning')
  const idx=known.indexOf(i.message)
  assert.ok(idx>=0,'unexpected warning')
  known.splice(idx,1)
}
console.log('compiled, known warnings:',issues.length)
const abi=x.contracts['src.sol'].ZombieFactory.abi
const sig=a=>a.map(v=>v.type).join(',')
assert.deepEqual(abi.map(a=>[a.type,a.name,sig(a.inputs),sig(a.outputs||[]),a.stateMutability||'']).sort(),[
 ['function','createRandomZombie','string','','nonpayable'],['function','zombies','uint256','string,uint256','view'],
 ['event','NewZombie','uint256,string,uint256','','']].sort(),'ABI')
const nodes=x.sources['src.sol'].ast.nodes.find(n=>n.name==='ZombieFactory').nodes
const get=k=>nodes.find(n=>n.name===k)
assert.equal(get('dnaDigits').value.value,'16','digits')
const m=get('dnaModulus').value
assert.deepEqual([m.operator,m.leftExpression.value,m.rightExpression.name],['**','10','dnaDigits'],'modulus')
const [gen,ret]=get('_generateRandomDna').body.statements
assert.deepEqual([gen.initialValue.arguments[0].expression.name,gen.initialValue.arguments[0].arguments[0].name],['keccak256','_str'],'input')
assert.deepEqual([ret.expression.operator,ret.expression.leftExpression.name,ret.expression.rightExpression.name],['%','rand','dnaModulus'],'range')
const [push,signal]=get('_createZombie').body.statements
const id=push.initialValue
assert.deepEqual([id.leftExpression.expression.expression.name,id.leftExpression.expression.memberName,id.operator,id.rightExpression.value],['zombies','push','-','1'],'index')
assert.deepEqual(id.leftExpression.arguments[0].arguments.map(v=>v.name),['_name','_dna'],'record')
const event=signal.nodeType==='EmitStatement'?signal.eventCall:signal.expression
assert.deepEqual([event.expression.name,...event.arguments.map(v=>v.name)],['NewZombie','id','_name','_dna'],'event fields')
const [seed,call]=get('createRandomZombie').body.statements
assert.deepEqual([seed.initialValue.expression.name,seed.initialValue.arguments[0].name,call.expression.expression.name,...call.expression.arguments.map(v=>v.name)],['_generateRandomDna','_name','_createZombie','_name','randDna'],'forward')
console.log('PASS ABI, digits, modulus, range, index, record, event and forwarding')
