#!/usr/bin/env bash
# Smoke test on an emulator: the title with the clinic in 3D, a whole first night treated by the right answers (one
# patient treated wrong), the ward, the results, the casebook, the town at night and upgrades.
PKG=com.anuragstpl.nightvet
source "$(dirname "$0")/${SMOKE_HEAD:-head.sh}"
shot 01-title
connect
js "JSON.stringify({banner: getComputedStyle(document.documentElement).getPropertyValue('--banner'), top: getComputedStyle(document.documentElement).getPropertyValue('--top'), text: __g.text().slice(0,80), gl: !!document.createElement('canvas').getContext('webgl2')})"
js "(async()=>{ __g.auto([1], 1, 400).then(r=>window.__r=r); await new Promise(r=>setTimeout(r,30000)); return String(window.__r||'playing') })()"
shot 02-exam
js "(async()=>{ const r = await __g.auto([1], -1, 300); return r.slice(0,200) })()"
shot 03-results
js "(async()=>{ __g.go.casebook(); await new Promise(r=>setTimeout(r,1500)); return __g.text().slice(0,200) })()"
shot 04-casebook
js "(async()=>{ __g.go.town(); await new Promise(r=>setTimeout(r,9000)); return __g.text().slice(0,200) })()"
shot 05-town
js "(async()=>{ __g.go.upgrades(); await new Promise(r=>setTimeout(r,1500)); return __g.text().slice(0,200) })()"
shot 06-upgrades
js "(async()=>{ __g.go.title(); await new Promise(r=>setTimeout(r,5000)); return __g.text().slice(0,120) })()"
shot 07-title
finish
