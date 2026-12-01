'use client'
import { useEffect, useRef, useState } from 'react'
// The LeanPad mark in 3D: a lavender coin, a phyllotaxis field of violet beads, and a raised ink square (the proof) at its centre.
// Slow turn, soft studio light, pointer parallax. Static render on small screens, low-power devices, reduced motion or no WebGL.
const GA = Math.PI * (3 - Math.sqrt(5))
export default function Mark3D({ still = false, bg = null as string | null, angle = 0, onReady }: { still?: boolean; bg?: string | null; angle?: number; onReady?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)
  useEffect(() => {
    const el = ref.current!
    const low = !still && (matchMedia('(prefers-reduced-motion: reduce)').matches || innerWidth < 720 || (navigator.hardwareConcurrency || 8) <= 4)
    const gl = document.createElement('canvas').getContext('webgl2')
    if (low || !gl) { setFallback(true); return }
    let stop = () => {}
    ;(async () => {
      const THREE = await import('three')
      const { RoundedBoxGeometry } = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
      const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js')
      const W = () => el.clientWidth || 1
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !bg, preserveDrawingBuffer: still })
      renderer.setPixelRatio(still ? 1 : Math.min(2, devicePixelRatio || 1)); renderer.setSize(W(), W())
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92
      renderer.outputColorSpace = THREE.SRGBColorSpace
      el.appendChild(renderer.domElement)
      const scene = new THREE.Scene(); if (bg) scene.background = new THREE.Color(bg)
      const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0, 6.6)
      const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(-2.5, 3, 4); scene.add(key)
      const rim = new THREE.DirectionalLight('#b9a6ff', 1.2); rim.position.set(3, -2, -2); scene.add(rim)
      scene.add(new THREE.HemisphereLight('#f4f0ff', '#2a2150', 0.5))
      const g = new THREE.Group(); scene.add(g)
      const R = 1.25
      // coin body
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.16, 128, 1), new THREE.MeshPhysicalMaterial({ color: '#bfaeff', roughness: 0.72, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.6, envMapIntensity: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#c9bbff') }))
      coin.rotation.x = Math.PI / 2; coin.position.z = -0.08; g.add(coin)
      const rimRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.04, 0.028, 24, 160), new THREE.MeshPhysicalMaterial({ color: '#4b2fb8', roughness: 0.3, metalness: 0.1, clearcoat: 1 }))
      g.add(rimRing)
      // beads
      const N = 760, c = R / Math.sqrt(N), CORE = 0.205
      const beadGeo = new THREE.SphereGeometry(1, 20, 14)
      const beadMat = new THREE.MeshPhysicalMaterial({ roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.15 })
      const beads = new THREE.InstancedMesh(beadGeo, beadMat, N); let n = 0
      const m = new THREE.Matrix4(), col = new THREE.Color(), lav = new THREE.Color('#9d84ff'), vio = new THREE.Color('#6d4ae0'), vio2 = new THREE.Color('#4b2fb8')
      for (let k = 1; k < N; k++) {
        const r = c * Math.sqrt(k), th = k * GA, x = r * Math.cos(th), y = r * Math.sin(th), u = r / R
        const dq = Math.max(Math.abs(x), Math.abs(y)) / R, gg = (dq - CORE) / 0.2; if (gg <= 0) continue
        const edge = 1 - Math.max(0, (u - 0.72) / 0.28) ** 1.6, s = Math.min(1, gg) ** 1.4 * (0.35 + 0.65 * edge), rad = c * 0.56 * s
        if (rad < c * 0.08) continue
        m.makeScale(rad, rad, rad * 0.75); m.setPosition(x, y, 0.005); beads.setMatrixAt(n, m)
        const t = Math.max(0, Math.min(1, (x - y) / (2 * R) * 0.9 + 0.5))
        col.copy(t < 0.625 ? lav : vio).lerp(t < 0.625 ? vio : vio2, t < 0.625 ? t * 1.6 : (t - 0.625) / 0.375); beads.setColorAt(n, col); n++
      }
      beads.count = n; g.add(beads)
      // the proof: a raised rounded square
      const side = R * CORE * 2
      const core = new THREE.Mesh(new RoundedBoxGeometry(side, side, 0.32, 6, 0.05), new THREE.MeshPhysicalMaterial({ color: '#1a1336', roughness: 0.62, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.04 }))
      core.position.z = 0.12; g.add(core)
      let px = 0, py = 0
      const move = (e: PointerEvent) => { px = (e.clientX / innerWidth - 0.5) * 2; py = (e.clientY / innerHeight - 0.5) * 2 }
      addEventListener('pointermove', move, { passive: true })
      const resize = () => { renderer.setSize(W(), W()) }; addEventListener('resize', resize)
      let visible = true; const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }); io.observe(el)
      let raf = 0; const t0 = performance.now(); let sx = 0, sy = 0
      const pose = (t: number) => {
        sx += (px - sx) * 0.04; sy += (py - sy) * 0.04
        g.rotation.y = still ? angle * 0.7 : Math.sin(t * 0.32) * 0.55 + sx * 0.25
        g.rotation.x = still ? -0.3 : -0.28 + Math.sin(t * 0.21) * 0.08 + sy * 0.15
        g.rotation.z = still ? 0.06 : Math.sin(t * 0.17) * 0.05
        g.position.y = still ? 0 : Math.sin(t * 0.6) * 0.04
      }
      if (still) { pose(0); renderer.render(scene, cam); el.dataset.ready = '1'; onReady?.() }
      else { const loop = (now: number) => { raf = requestAnimationFrame(loop); if (!visible) return; pose((now - t0) / 1000); renderer.render(scene, cam) }; raf = requestAnimationFrame(loop); el.dataset.ready = '1' }
      stop = () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('pointermove', move); removeEventListener('resize', resize); renderer.dispose(); pm.dispose(); renderer.domElement.remove() }
    })().catch(() => setFallback(true))
    return () => stop()
  }, [still, bg, angle, onReady])
  return <div ref={ref} className="mark3d">{fallback && <img src="/mark-3d.png" alt="The LeanPad mark: a violet dotted coin with a dark square at its centre" />}</div>
}
