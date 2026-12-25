import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

import { type HeroSceneProps } from './types'

import styles from './styles.module.sass'

const PauseIcon: React.FC = () => (
    <svg
        width={'15'}
        height={'15'}
        viewBox={'0 0 24 24'}
        fill={'none'}
        stroke={'currentColor'}
        strokeWidth={'1.75'}
        strokeLinecap={'round'}
        strokeLinejoin={'round'}
        aria-hidden={'true'}
    >
        <rect
            x={'6'}
            y={'4'}
            width={'4'}
            height={'16'}
            rx={'1'}
        />
        <rect
            x={'14'}
            y={'4'}
            width={'4'}
            height={'16'}
            rx={'1'}
        />
    </svg>
)

const PlayIcon: React.FC = () => (
    <svg
        width={'15'}
        height={'15'}
        viewBox={'0 0 24 24'}
        fill={'none'}
        stroke={'currentColor'}
        strokeWidth={'1.75'}
        strokeLinecap={'round'}
        strokeLinejoin={'round'}
        aria-hidden={'true'}
    >
        <polygon points={'6 4 20 12 6 20 6 4'} />
    </svg>
)

const FallbackPolyhedron: React.FC = () => (
    <div className={styles.fallbackWrapper}>
        <svg
            className={styles.fallbackPolyhedron}
            viewBox={'0 0 200 200'}
            fill={'none'}
            aria-hidden={'true'}
        >
            <ellipse
                cx={'100'}
                cy={'100'}
                rx={'78'}
                ry={'28'}
                transform={'rotate(-24 100 100)'}
                stroke={'#2563eb'}
                strokeWidth={'1.5'}
                strokeOpacity={'0.75'}
            />
            <ellipse
                cx={'100'}
                cy={'100'}
                rx={'78'}
                ry={'28'}
                transform={'rotate(32 100 100)'}
                stroke={'#22d3ee'}
                strokeWidth={'1.5'}
                strokeOpacity={'0.8'}
            />
            <polygon
                points={'100,26 158,62 158,138 100,174 42,138 42,62'}
                fill={'rgba(11, 37, 89, 0.72)'}
                stroke={'#38bdf8'}
                strokeWidth={'1.75'}
            />
            <polygon
                points={'100,46 140,72 140,128 100,154 60,128 60,72'}
                fill={'rgba(12, 74, 110, 0.45)'}
                stroke={'#38bdf8'}
                strokeWidth={'1.2'}
                strokeOpacity={'0.7'}
            />
            <line
                x1={'100'}
                y1={'26'}
                x2={'100'}
                y2={'174'}
                stroke={'#38bdf8'}
                strokeOpacity={'0.45'}
            />
            <line
                x1={'42'}
                y1={'62'}
                x2={'158'}
                y2={'138'}
                stroke={'#38bdf8'}
                strokeOpacity={'0.45'}
            />
            <line
                x1={'158'}
                y1={'62'}
                x2={'42'}
                y2={'138'}
                stroke={'#38bdf8'}
                strokeOpacity={'0.45'}
            />
        </svg>
    </div>
)

const disposeSceneResources = (scene: THREE.Scene): void => {
    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()

    scene.traverse((object) => {
        const meshLike = object as THREE.Mesh | THREE.LineSegments

        if (meshLike.geometry instanceof THREE.BufferGeometry) {
            geometries.add(meshLike.geometry)
        }

        if (Array.isArray(meshLike.material)) {
            meshLike.material.forEach((mat) => {
                materials.add(mat)
            })
        } else if (meshLike.material instanceof THREE.Material) {
            materials.add(meshLike.material)
        }
    })

    geometries.forEach((geo) => {
        geo.dispose()
    })

    materials.forEach((mat) => {
        mat.dispose()
    })
}

export const HeroScene: React.FC<HeroSceneProps> = ({ className }) => {
    const mountRef = useRef<HTMLDivElement | null>(null)
    const isPausedRef = useRef<boolean>(false)
    const [isPaused, setIsPaused] = useState<boolean>(false)
    const [webglSupported, setWebglSupported] = useState<boolean>(true)

    const handleTogglePause = (): void => {
        setIsPaused((prev) => {
            const next = !prev
            isPausedRef.current = next
            return next
        })
    }

    useEffect(() => {
        const prefersReduced =
            typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

        if (prefersReduced) {
            isPausedRef.current = true
            setIsPaused(true)
        }

        const mount = mountRef.current

        if (!mount) {
            return undefined
        }

        let renderer: THREE.WebGLRenderer | null = null

        try {
            const isMobileInit = window.innerWidth <= 768
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: !isMobileInit
            })
        } catch {
            setWebglSupported(false)
            return undefined
        }

        const isMobile = window.innerWidth <= 768
        let width = mount.clientWidth || 360
        let height = mount.clientHeight || (isMobile ? 250 : 330)

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2))
        renderer.setSize(width, height)
        renderer.setClearColor(0x000000, 0)
        mount.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100)
        camera.position.set(0, 0, 5.4)

        const coreGroup = new THREE.Group()
        scene.add(coreGroup)

        const innerGeometry = new THREE.IcosahedronGeometry(1.05, 1)
        const innerMaterial = new THREE.MeshStandardMaterial({
            color: '#0b2559',
            emissive: '#0c4a6e',
            emissiveIntensity: 0.55,
            flatShading: true,
            metalness: 0.72,
            roughness: 0.22
        })
        const innerCore = new THREE.Mesh(innerGeometry, innerMaterial)
        coreGroup.add(innerCore)

        const cageSourceGeometry = new THREE.IcosahedronGeometry(1.28, 1)
        const cageEdgesGeometry = new THREE.EdgesGeometry(cageSourceGeometry)
        cageSourceGeometry.dispose()

        const cageMaterial = new THREE.LineBasicMaterial({
            color: '#38bdf8',
            opacity: 0.68,
            transparent: true
        })
        const outerCage = new THREE.LineSegments(cageEdgesGeometry, cageMaterial)
        coreGroup.add(outerCage)

        const ringSegments = isMobile ? 48 : 84
        const ringGeometryOne = new THREE.TorusGeometry(1.68, 0.018, 12, ringSegments)
        const ringMaterialOne = new THREE.MeshStandardMaterial({
            color: '#2563eb',
            emissive: '#2563eb',
            emissiveIntensity: 0.6,
            metalness: 0.8,
            roughness: 0.2
        })
        const ringOne = new THREE.Mesh(ringGeometryOne, ringMaterialOne)
        ringOne.rotation.x = Math.PI * 0.36
        ringOne.rotation.y = Math.PI * 0.14
        coreGroup.add(ringOne)

        const ringGeometryTwo = new THREE.TorusGeometry(1.68, 0.018, 12, ringSegments)
        const ringMaterialTwo = new THREE.MeshStandardMaterial({
            color: '#22d3ee',
            emissive: '#0891b2',
            emissiveIntensity: 0.65,
            metalness: 0.8,
            roughness: 0.2
        })
        const ringTwo = new THREE.Mesh(ringGeometryTwo, ringMaterialTwo)
        ringTwo.rotation.x = -Math.PI * 0.28
        ringTwo.rotation.z = Math.PI * 0.22
        coreGroup.add(ringTwo)

        const satelliteGeometry = new THREE.SphereGeometry(0.055, 12, 12)
        const satelliteMaterial = new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
        const satellites: Array<{ angle: number; mesh: THREE.Mesh; radius: number; speed: number; tilt: number }> = [
            {
                angle: 0,
                mesh: new THREE.Mesh(satelliteGeometry, satelliteMaterial),
                radius: 1.68,
                speed: 0.9,
                tilt: 0.6
            },
            {
                angle: (Math.PI * 2) / 3,
                mesh: new THREE.Mesh(satelliteGeometry, satelliteMaterial),
                radius: 1.72,
                speed: -0.75,
                tilt: -0.5
            },
            {
                angle: (Math.PI * 4) / 3,
                mesh: new THREE.Mesh(satelliteGeometry, satelliteMaterial),
                radius: 1.64,
                speed: 0.6,
                tilt: 0.95
            }
        ]

        satellites.forEach((satellite) => {
            coreGroup.add(satellite.mesh)
        })

        const ambientLight = new THREE.AmbientLight('#93c5fd', 0.8)
        scene.add(ambientLight)

        const keyLight = new THREE.DirectionalLight('#38bdf8', 2.2)
        keyLight.position.set(4, 3, 5)
        scene.add(keyLight)

        const rimLight = new THREE.DirectionalLight('#2563eb', 1.6)
        rimLight.position.set(-4, -2, -3)
        scene.add(rimLight)

        const cursorLight = new THREE.PointLight('#22d3ee', 2.6, 10)
        cursorLight.position.set(0, 0, 3.2)
        scene.add(cursorLight)

        const pointerTarget = { x: 0, y: 0 }
        let isDisposed = false
        let animationFrameId: number | null = null
        let elapsed = 0
        let lastTime = performance.now()
        let spinOffset = 0

        const updateSatellites = (timeValue: number): void => {
            satellites.forEach((satellite) => {
                const theta = satellite.angle + timeValue * satellite.speed
                satellite.mesh.position.set(
                    Math.cos(theta) * satellite.radius,
                    Math.sin(theta) * satellite.radius * Math.sin(satellite.tilt),
                    Math.sin(theta) * satellite.radius * Math.cos(satellite.tilt)
                )
            })
        }

        const renderScene = (): void => {
            if (!renderer || isDisposed) {
                return
            }

            renderer.render(scene, camera)
        }

        updateSatellites(0)
        coreGroup.rotation.set(0.22, -0.35, 0)
        renderScene()

        const animate = (now: number): void => {
            if (isDisposed) {
                return
            }

            const delta = Math.min((now - lastTime) / 1000, 0.05)
            lastTime = now

            if (!isPausedRef.current && !document.hidden) {
                elapsed += delta
                spinOffset += delta * 0.34

                ringOne.rotation.z += delta * 0.32
                ringTwo.rotation.y -= delta * 0.28
                outerCage.rotation.y -= delta * 0.14
                updateSatellites(elapsed)

                const targetRotY = spinOffset + pointerTarget.x * 0.55
                const targetRotX = 0.18 + pointerTarget.y * 0.42
                coreGroup.rotation.y += (targetRotY - coreGroup.rotation.y) * 0.08
                coreGroup.rotation.x += (targetRotX - coreGroup.rotation.x) * 0.08
                coreGroup.position.y = Math.sin(elapsed * 1.45) * 0.11

                cursorLight.position.x += (pointerTarget.x * 3.2 - cursorLight.position.x) * 0.08
                cursorLight.position.y += (pointerTarget.y * 2.4 - cursorLight.position.y) * 0.08

                renderScene()
            }

            animationFrameId = requestAnimationFrame(animate)
        }

        animationFrameId = requestAnimationFrame(animate)

        const handlePointerMove = (event: PointerEvent): void => {
            const rect = mount.getBoundingClientRect()
            const baseWidth = rect.width > 0 ? rect.width : window.innerWidth || 1
            const baseHeight = rect.height > 0 ? rect.height : window.innerHeight || 1
            const relativeX = ((event.clientX - rect.left) / baseWidth) * 2 - 1
            const relativeY = -((event.clientY - rect.top) / baseHeight) * 2 + 1

            pointerTarget.x = Math.max(-1, Math.min(1, relativeX))
            pointerTarget.y = Math.max(-1, Math.min(1, relativeY))
        }

        const handlePointerLeave = (): void => {
            pointerTarget.x = 0
            pointerTarget.y = 0
        }

        const handleResize = (): void => {
            if (!renderer || isDisposed) {
                return
            }

            const nextWidth = mount.clientWidth || 360
            const nextHeight = mount.clientHeight || (window.innerWidth <= 768 ? 250 : 330)
            width = nextWidth
            height = nextHeight
            camera.aspect = width / height
            camera.updateProjectionMatrix()
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 768 ? 1.5 : 2))
            renderer.setSize(width, height)
            renderScene()
        }

        let resizeObserver: ResizeObserver | null = null

        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(handleResize)
            resizeObserver.observe(mount)
        } else {
            window.addEventListener('resize', handleResize, { passive: true })
        }

        window.addEventListener('pointermove', handlePointerMove, { passive: true })
        mount.addEventListener('pointerleave', handlePointerLeave)

        return () => {
            isDisposed = true

            if (animationFrameId != null) {
                cancelAnimationFrame(animationFrameId)
            }

            if (resizeObserver) {
                resizeObserver.disconnect()
            } else {
                window.removeEventListener('resize', handleResize)
            }

            window.removeEventListener('pointermove', handlePointerMove)
            mount.removeEventListener('pointerleave', handlePointerLeave)

            disposeSceneResources(scene)

            if (renderer) {
                renderer.dispose()
                renderer.forceContextLoss?.()

                if (renderer.domElement.parentNode === mount) {
                    mount.removeChild(renderer.domElement)
                }
            }
        }
    }, [])

    const rootClassName = className ? `${styles.sceneStage} ${className}` : styles.sceneStage

    return (
        <div
            className={rootClassName}
            data-testid={'hero-3d-scene'}
            role={'img'}
            aria-label={'Interactive 3D system core'}
        >
            {webglSupported ? (
                <div
                    ref={mountRef}
                    className={styles.canvasHost}
                />
            ) : (
                <FallbackPolyhedron />
            )}
            <button
                type={'button'}
                onClick={handleTogglePause}
                aria-label={isPaused ? 'Play 3D animation' : 'Pause 3D animation'}
                className={styles.controlButton}
            >
                {isPaused ? <PlayIcon /> : <PauseIcon />}
            </button>
        </div>
    )
}

export default HeroScene
