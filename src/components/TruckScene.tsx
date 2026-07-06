import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  PerformanceMonitor,
  RoundedBox,
} from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import type { GpuTier } from '../lib/quality'

const ROAD_SPEED = 24

/* ---------------------------------- signage ---------------------------------- */

function useSignageTexture() {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null)
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    let cancelled = false

    async function draw() {
      const logo = new Image()
      logo.src = '/assets/logo-mark.jpg'
      await Promise.all([
        document.fonts.load('800 240px "Big Shoulders Display"'),
        document.fonts.load('600 64px "Outfit"'),
        document.fonts.load('400 40px "Outfit"'),
        new Promise((resolve, reject) => {
          logo.onload = resolve
          logo.onerror = reject
        }),
      ]).catch(() => undefined)
      if (cancelled) return

      // matches the cargo-box side ratio (4.5 : 2.5)
      const W = 2048
      const H = 1138
      const oy = (H - 1024) / 2
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')!

      // base paint
      ctx.fillStyle = '#0b0e15'
      ctx.fillRect(0, 0, W, H)

      // brushed vinyl grain
      for (let i = 0; i < 1400; i++) {
        const x = Math.random() * W
        const light = Math.random() > 0.5
        ctx.strokeStyle = light
          ? `rgba(255,255,255,${0.004 + Math.random() * 0.012})`
          : `rgba(0,0,0,${0.02 + Math.random() * 0.05})`
        ctx.lineWidth = 1 + Math.random() * 1.5
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x + (Math.random() - 0.5) * 8, H)
        ctx.stroke()
      }

      // panel seams with soft occlusion
      for (const fx of [0.16, 0.5, 0.84]) {
        const x = fx * W
        const grad = ctx.createLinearGradient(x - 26, 0, x + 26, 0)
        grad.addColorStop(0, 'rgba(0,0,0,0)')
        grad.addColorStop(0.5, 'rgba(0,0,0,0.28)')
        grad.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = grad
        ctx.fillRect(x - 26, 0, 52, H)
        ctx.fillStyle = 'rgba(0,0,0,0.55)'
        ctx.fillRect(x - 1.5, 0, 3, H)
        ctx.fillStyle = 'rgba(255,255,255,0.05)'
        ctx.fillRect(x + 1.5, 0, 1.5, H)
      }

      // rivet lines
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      for (let x = 48; x < W; x += 72) {
        ctx.beginPath()
        ctx.arc(x, oy + 42, 3.2, 0, Math.PI * 2)
        ctx.arc(x, oy + 978, 3.2, 0, Math.PI * 2)
        ctx.fill()
      }

      // --- decal: chevron mark + wordmark, centered ---
      const cx = W / 2
      const logoW = 340
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      ctx.drawImage(logo, cx - logoW / 2, oy + 96, logoW, logoW)
      ctx.restore()

      const spaced = (
        text: string,
        font: string,
        fill: string | CanvasGradient,
        y: number,
        tracking: number,
      ) => {
        ctx.font = font
        ctx.fillStyle = fill
        ctx.textBaseline = 'alphabetic'
        const widths = [...text].map((ch) => ctx.measureText(ch).width)
        const total = widths.reduce((a, b) => a + b, 0) + tracking * (text.length - 1)
        let x = cx - total / 2
        ;[...text].forEach((ch, i) => {
          ctx.fillText(ch, x, y)
          x += widths[i] + tracking
        })
      }

      const wordGrad = ctx.createLinearGradient(0, oy + 470, 0, oy + 690)
      wordGrad.addColorStop(0, '#ffffff')
      wordGrad.addColorStop(1, '#c9d6e6')
      spaced('VERTEX', '800 230px "Big Shoulders Display"', wordGrad, oy + 688, 30)
      spaced('AUTO SUPPLY', '600 62px "Outfit"', '#60a5fa', oy + 790, 34)

      ctx.fillStyle = 'rgba(96,165,250,0.55)'
      ctx.fillRect(cx - 300, oy + 830, 600, 2)
      spaced('VERTEXAUTOSUPPLY.COM', '400 34px "Outfit"', 'rgba(255,255,255,0.42)', oy + 898, 14)

      // ambient occlusion at panel top/bottom + sheen band
      const ao = ctx.createLinearGradient(0, 0, 0, H)
      ao.addColorStop(0, 'rgba(0,0,0,0.42)')
      ao.addColorStop(0.16, 'rgba(0,0,0,0)')
      ao.addColorStop(0.85, 'rgba(0,0,0,0)')
      ao.addColorStop(1, 'rgba(0,0,0,0.5)')
      ctx.fillStyle = ao
      ctx.fillRect(0, 0, W, H)

      const sheen = ctx.createLinearGradient(300, 0, 1400, H)
      sheen.addColorStop(0, 'rgba(255,255,255,0)')
      sheen.addColorStop(0.48, 'rgba(255,255,255,0.045)')
      sheen.addColorStop(0.52, 'rgba(160,200,255,0.05)')
      sheen.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = sheen
      ctx.fillRect(0, 0, W, H)

      const tex = new THREE.CanvasTexture(canvas)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
      setTexture(tex)
    }

    void draw()
    return () => {
      cancelled = true
    }
  }, [gl])

  return texture
}

/* ----------------------------------- truck ----------------------------------- */

function Wheel({
  position,
  spin,
}: {
  position: [number, number, number]
  spin: React.RefObject<THREE.Group[]>
}) {
  const ref = useRef<THREE.Group>(null)
  useEffect(() => {
    if (ref.current) spin.current.push(ref.current)
  }, [spin])
  return (
    <group ref={ref} position={position}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.42, 0.42, 0.3, 28]} />
        <meshStandardMaterial color="#05070a" roughness={0.92} metalness={0.05} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.24, 0.24, 0.315, 24]} />
        <meshStandardMaterial color="#aeb8c4" roughness={0.28} metalness={1} envMapIntensity={1.4} />
      </mesh>
    </group>
  )
}

function Truck({ signage, tier }: { signage: THREE.CanvasTexture | null; tier: GpuTier }) {
  const body = useRef<THREE.Group>(null)
  const wheels = useRef<THREE.Group[]>([])
  const high = tier === 'high'

  const bodyMat = useMemo(
    () =>
      high
        ? new THREE.MeshPhysicalMaterial({
            color: '#0c0f16',
            metalness: 0.55,
            roughness: 0.4,
            clearcoat: 0.55,
            clearcoatRoughness: 0.35,
            envMapIntensity: 0.9,
          })
        : new THREE.MeshStandardMaterial({
            color: '#0c0f16',
            metalness: 0.6,
            roughness: 0.38,
            envMapIntensity: 1,
          }),
    [high],
  )

  const boxMats = useMemo(() => {
    const side = high
      ? new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          metalness: 0.5,
          roughness: 0.46,
          clearcoat: 0.6,
          clearcoatRoughness: 0.32,
          envMapIntensity: 1.15,
        })
      : new THREE.MeshStandardMaterial({
          color: '#ffffff',
          metalness: 0.5,
          roughness: 0.44,
          envMapIntensity: 1.2,
        })
    const plain = bodyMat
    // +x, -x, +y, -y, +z, -z
    return [side, side.clone(), plain, plain, plain, plain]
  }, [bodyMat, high])

  useEffect(() => {
    if (!signage) return
    for (const i of [0, 1]) {
      const m = boxMats[i] as THREE.MeshStandardMaterial
      m.map = signage
      m.color.set('#ffffff')
      m.needsUpdate = true
    }
  }, [signage, boxMats])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    if (body.current) {
      body.current.position.y = 0.012 * Math.sin(t * 2.7) + 0.006 * Math.sin(t * 6.1)
      body.current.rotation.z = 0.004 * Math.sin(t * 1.9)
      body.current.rotation.x = 0.003 * Math.sin(t * 2.3 + 1)
    }
    for (const w of wheels.current) w.rotation.x -= (ROAD_SPEED * dt) / 0.42
  })

  const glassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0a121f',
        metalness: 1,
        roughness: 0.06,
        envMapIntensity: 1.8,
      }),
    [],
  )
  const chromeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d8dfe8',
        metalness: 1,
        roughness: 0.15,
        envMapIntensity: 1.6,
      }),
    [],
  )

  return (
    <group>
      <group ref={body}>
        {/* cargo box */}
        <mesh position={[0, 1.86, -0.75]} material={boxMats}>
          <boxGeometry args={[2.3, 2.5, 4.5]} />
        </mesh>
        {/* roof cap over box */}
        <RoundedBox args={[2.32, 0.12, 4.52]} radius={0.05} position={[0, 3.14, -0.75]} material={bodyMat} />
        {/* lower skirt / chassis */}
        <RoundedBox args={[2.2, 0.5, 5.6]} radius={0.08} position={[0, 0.62, 0]} material={bodyMat} />
        {/* cab block — solid, overlaps box front so there are no voids */}
        <RoundedBox args={[2.24, 1.9, 1.75]} radius={0.14} position={[0, 2.0, 1.85]} material={bodyMat} />
        {/* windshield slab embedded in cab front */}
        <mesh position={[0, 2.28, 2.56]} rotation={[-0.34, 0, 0]} material={glassMat}>
          <boxGeometry args={[1.98, 1.05, 0.06]} />
        </mesh>
        {/* side windows embedded in cab sides */}
        {[-1.13, 1.13].map((x) => (
          <mesh key={x} position={[x, 2.42, 1.78]} material={glassMat}>
            <boxGeometry args={[0.04, 0.62, 1.1]} />
          </mesh>
        ))}
        {/* hood / nose */}
        <RoundedBox args={[2.18, 0.85, 1.15]} radius={0.16} position={[0, 1.06, 2.62]} material={bodyMat} />

        {/* grille */}
        <mesh position={[0, 0.98, 3.16]}>
          <boxGeometry args={[1.5, 0.5, 0.05]} />
          <meshStandardMaterial color="#04060a" roughness={0.6} metalness={0.7} />
        </mesh>
        {/* chrome bumper */}
        <RoundedBox args={[2.22, 0.22, 0.18]} radius={0.06} position={[0, 0.52, 3.14]} material={chromeMat} />
        {/* chrome side trim strips along the skirt */}
        {[-1.11, 1.11].map((x) => (
          <mesh key={x} position={[x, 0.86, -0.2]} material={chromeMat}>
            <boxGeometry args={[0.02, 0.05, 5.1]} />
          </mesh>
        ))}

        {/* headlights */}
        {[-0.78, 0.78].map((x) => (
          <group key={x}>
            <RoundedBox args={[0.42, 0.16, 0.06]} radius={0.04} position={[x, 1.32, 3.19]}>
              <meshStandardMaterial
                color="#eaf4ff"
                emissive="#dff0ff"
                emissiveIntensity={5.5}
                toneMapped={false}
              />
            </RoundedBox>
            {high && (
              <spotLight
                position={[x, 1.3, 3.22]}
                target-position={[x * 1.6, 0.2, 14]}
                angle={0.5}
                penumbra={0.7}
                intensity={30}
                distance={26}
                color="#cfe6ff"
              />
            )}
          </group>
        ))}
        {/* amber cab roof markers */}
        {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => (
          <mesh key={x} position={[x, 2.97, 2.55]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial
              color="#ffb35c"
              emissive="#ff9a2e"
              emissiveIntensity={4}
              toneMapped={false}
            />
          </mesh>
        ))}
        {/* mirrors with arms */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 1.2, 2.5, 2.45]} rotation={[0, 0, s * -0.5]} material={bodyMat}>
              <boxGeometry args={[0.3, 0.035, 0.035]} />
            </mesh>
            <mesh position={[s * 1.34, 2.36, 2.45]} material={glassMat}>
              <boxGeometry args={[0.05, 0.3, 0.15]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* wheels: front pair + rear duals */}
      <Wheel position={[-1.02, 0.42, 2.35]} spin={wheels} />
      <Wheel position={[1.02, 0.42, 2.35]} spin={wheels} />
      <Wheel position={[-1.02, 0.42, -1.25]} spin={wheels} />
      <Wheel position={[1.02, 0.42, -1.25]} spin={wheels} />
      <Wheel position={[-1.02, 0.42, -2.15]} spin={wheels} />
      <Wheel position={[1.02, 0.42, -2.15]} spin={wheels} />
    </group>
  )
}

/* ------------------------------ glow + road motion ---------------------------- */

function makeGradientTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 256) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function Underglow() {
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const tex = useMemo(
    () =>
      makeGradientTexture((ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2)
        g.addColorStop(0, 'rgba(96,190,255,0.95)')
        g.addColorStop(0.45, 'rgba(37,99,235,0.55)')
        g.addColorStop(1, 'rgba(37,99,235,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }),
    [],
  )
  useFrame((state) => {
    if (mat.current) mat.current.opacity = 0.82 + 0.14 * Math.sin(state.clock.elapsedTime * 3.1)
  })
  return (
    <>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.6, 6.8]} />
        <meshBasicMaterial
          ref={mat}
          map={tex}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <pointLight position={[0, 0.18, 0.6]} color="#3b82f6" intensity={10} distance={4.5} />
      <pointLight position={[0, 0.18, -2]} color="#60c8ff" intensity={8} distance={4} />
    </>
  )
}

function LightTrails() {
  const tex = useMemo(
    () =>
      makeGradientTexture((ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, 0)
        g.addColorStop(0, 'rgba(120,210,255,0)')
        g.addColorStop(0.75, 'rgba(80,160,255,0.5)')
        g.addColorStop(1, 'rgba(140,220,255,0.9)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }, 512, 64),
    [],
  )
  const group = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (group.current) {
      const s = 1 + 0.06 * Math.sin(state.clock.elapsedTime * 5.2)
      group.current.scale.z = s
    }
  })
  return (
    <group ref={group}>
      {[-1.25, 1.25].map((x) => (
        <mesh key={x} position={[x, 0.42, -8.6]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[12, 0.55]} />
          <meshBasicMaterial
            map={tex}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  )
}

function LaneDashes() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const offsets = useMemo(() => {
    const arr: { x: number; z: number }[] = []
    for (let lane = 0; lane < 2; lane++) {
      for (let i = 0; i < 9; i++) {
        arr.push({ x: lane === 0 ? -2.35 : 2.35, z: -70 + i * 10 })
      }
    }
    return arr
  }, [])
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((_, dt) => {
    if (!ref.current) return
    offsets.forEach((o, i) => {
      o.z += ROAD_SPEED * dt
      if (o.z > 18) o.z -= 90
      dummy.position.set(o.x, 0.015, o.z)
      dummy.updateMatrix()
      ref.current!.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 18]}>
      <boxGeometry args={[0.1, 0.012, 1.4]} />
      <meshStandardMaterial
        color="#9fb4cc"
        emissive="#b9d2ee"
        emissiveIntensity={0.9}
        toneMapped={false}
        roughness={0.6}
      />
    </instancedMesh>
  )
}

function RoadsideStreaks() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const offsets = useMemo(() => {
    const arr: { x: number; y: number; z: number; s: number }[] = []
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1
      arr.push({
        x: side * (8 + Math.random() * 6),
        y: 0.12 + Math.random() * 0.7,
        z: -80 + Math.random() * 95,
        s: 1.6 + Math.random() * 2.6,
      })
    }
    return arr
  }, [])
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((_, dt) => {
    if (!ref.current) return
    offsets.forEach((o, i) => {
      o.z += ROAD_SPEED * 1.55 * dt
      if (o.z > 16) o.z -= 96
      dummy.position.set(o.x, o.y, o.z)
      dummy.scale.set(1, 1, o.s)
      dummy.updateMatrix()
      ref.current!.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 16]}>
      <boxGeometry args={[0.04, 0.03, 3.4]} />
      <meshStandardMaterial
        color="#4a7dd6"
        emissive="#5fa0ff"
        emissiveIntensity={2}
        toneMapped={false}
      />
    </instancedMesh>
  )
}

function Road({ tier }: { tier: GpuTier }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -18]}>
      <planeGeometry args={[46, 130]} />
      {tier === 'high' ? (
        <MeshReflectorMaterial
          color="#03060c"
          resolution={1024}
          mirror={0.45}
          blur={[300, 80]}
          mixBlur={0.8}
          mixStrength={2.6}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          metalness={0.35}
          roughness={0.9}
          envMapIntensity={0.35}
        />
      ) : (
        <meshStandardMaterial
          color="#04070d"
          metalness={0.7}
          roughness={0.42}
          envMapIntensity={0.5}
        />
      )}
    </mesh>
  )
}

function HorizonGlow() {
  const tex = useMemo(
    () =>
      makeGradientTexture((ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h, 10, w / 2, h, w * 0.75)
        g.addColorStop(0, 'rgba(56,120,255,0.5)')
        g.addColorStop(0.5, 'rgba(37,99,235,0.16)')
        g.addColorStop(1, 'rgba(37,99,235,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }, 512, 256),
    [],
  )
  return (
    <mesh position={[0, 5.5, -58]}>
      <planeGeometry args={[90, 22]} />
      <meshBasicMaterial map={tex} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  )
}

/* ---------------------------------- camera rig -------------------------------- */

function Rig() {
  const { camera, size } = useThree()
  const pointer = useRef({ x: 0, y: 0 })
  const target = useMemo(() => new THREE.Vector3(0, 1.55, 0.4), [])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useFrame((state, dt) => {
    const aspect = size.width / size.height
    const pullBack = aspect < 1.5 ? (1.5 - aspect) * 4.2 : 0
    const scroll = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1)
    const t = state.clock.elapsedTime
    const bx = 4.1 + pointer.current.x * 0.55 + 0.08 * Math.sin(t * 0.4)
    const by = 2.15 - pointer.current.y * 0.3 + scroll * 1.6 + 0.05 * Math.sin(t * 0.53)
    const bz = 8.3 + pullBack + scroll * 2.2
    camera.position.x = THREE.MathUtils.damp(camera.position.x, bx, 2.4, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, by, 2.4, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, bz, 2.4, dt)
    camera.lookAt(target)
  })
  return null
}

/* ---------------------------- dev capture driver ------------------------------ */

declare global {
  interface Window {
    __advance?: (t: number) => void
  }
}

function DevDriver() {
  const advance = useThree((s) => s.advance)
  const set = useThree((s) => s.set)
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('headless')) return
    set({ frameloop: 'never' })
    window.__advance = (t: number) => advance(t, true)
  }, [advance, set])
  return null
}

/* ----------------------------------- scene ------------------------------------ */

function SceneContents({ tier }: { tier: GpuTier }) {
  const signage = useSignageTexture()
  return (
    <>
      <color attach="background" args={['#050810']} />
      <fog attach="fog" args={['#050810', 14, 62]} />

      <ambientLight intensity={0.25} color="#2a3f66" />
      <directionalLight position={[6, 12, 4]} intensity={1.1} color="#b8ccf0" />
      <directionalLight position={[-8, 6, -6]} intensity={0.5} color="#2563eb" />

      <group rotation={[0, -0.24, 0]}>
        <Truck signage={signage} tier={tier} />
        <Underglow />
        <LightTrails />
        <ContactShadows opacity={0.55} scale={[7, 9]} blur={2.6} far={3.2} resolution={256} frames={1} position={[0, 0.03, 0]} />
      </group>
      <LaneDashes />
      <RoadsideStreaks />
      <Road tier={tier} />
      <HorizonGlow />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.4} color="#cfe0ff" position={[0, 9, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[12, 12, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#2563eb" position={[-9, 3, -4]} rotation={[0, Math.PI / 2, 0]} scale={[16, 4, 1]} />
        <Lightformer form="rect" intensity={2.6} color="#60a5fa" position={[9, 2.5, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[16, 3.5, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#8fb8ff" position={[0, 4, 12]} scale={[10, 3, 1]} />
      </Environment>

      <Rig />
      <DevDriver />

      <EffectComposer multisampling={tier === 'high' ? 4 : 0}>
        <Bloom mipmapBlur intensity={0.85} luminanceThreshold={1.1} luminanceSmoothing={0.25} />
        <Vignette eskil={false} offset={0.26} darkness={0.62} />
      </EffectComposer>
    </>
  )
}

export default function TruckScene({ tier, onDegrade }: { tier: GpuTier; onDegrade: () => void }) {
  const maxDpr = tier === 'high' ? 1.75 : 0.95
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, maxDpr))

  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [4.1, 2.15, 8.3], fov: 42 }}
      gl={{ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <PerformanceMonitor
        flipflops={4}
        bounds={() => [40, 60]}
        onDecline={() => setDpr((d) => Math.max(0.7, d - 0.2))}
        onIncline={() => setDpr((d) => Math.min(maxDpr, d + 0.15))}
        onFallback={onDegrade}
      >
        <SceneContents tier={tier} />
      </PerformanceMonitor>
    </Canvas>
  )
}
