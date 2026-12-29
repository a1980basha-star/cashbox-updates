import { writeFileSync } from 'node:fs'
import { makeKey, randomPayload, isValidKey } from '../src/keycheck.js'

const COUNT = 200
const keys = new Set()
while (keys.size < COUNT) {
  keys.add(makeKey(randomPayload()))
}

const list = [...keys]
if (list.length !== COUNT || !list.every(isValidKey)) {
  throw new Error('Self-verification failed for generated keys!')
}

// Verify negative cases as well
const fakeTests = [
  'BSH-AAAA-BBBB-2026',
  'BSH-1234-5678-2026',
  'LIC-ABCD-EFGH-2026',
  list[0].slice(0, -1) + '5',
  '',
]
if (fakeTests.some((fk) => isValidKey(fk))) {
  throw new Error('Negative verification failed!')
}

const lines = [
  '======================================================',
  '   مفاتيح ترخيص تطبيق الصندوق النقدي (تفعيل أوفلاين)   ',
  '   العدد: 200 مفتاح ترخيص صالح وجاهز للبيع للزبائن     ',
  '======================================================',
  '',
  ...list.map((k, i) => `${String(i + 1).padStart(3, '0')} - ${k}`),
  '',
]

writeFileSync('D:/New_Project/Tarakhees_Keys.txt', '\uFEFF' + lines.join('\r\n'), 'utf8')
console.log(`Successfully generated and verified ${list.length} offline keys in D:\\New_Project\\Tarakhees_Keys.txt`)
