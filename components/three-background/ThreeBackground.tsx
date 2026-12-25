import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

import { type ThreeBackgroundProps } from './types'

const PARTICLE_COLORS = ['#1d4ed8', '#3b82f6', '#38bdf8']

const createRadialTexture = (size: number, innerColor: string, midColor: string): THREE.CanvasTexture | null => {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')

    if (ctx == null) {
        return null
    }

    const center = size / 2
    const gradient = ctx.createRadialGradient(center, center, 0, center, center, center)
    gradient.addColorStop(0, innerColor)
    gradient.addColorStop(0.35, midColor)
    gradient.addColorStop(1, 'rgba(56, 189, 248, 0)')

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)

    const texture = new THREE.CanvasTexture(canvas)
    texture.needsUpdate = true

    return texture
}

const getIsLightTheme = (): boolean => document.documentElement.getAttribute('data-theme') === 'light'

export const ThreeBackground: React.FC<ThreeBackgroundProps> = ({ className }) => {
    const containerRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        const container = containerRef.current

        if (!container) {
            return undefined
        }

        let renderer: THREE.WebGLRenderer | null = null

        try {
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: false,
                powerPreference: 'low-power'
            })
        } catch {
            return undefined
        }

        const isMobile = window.innerWidth <= 768
        const particleCount = isMobile ? 130 : 340
        let width = window.innerWidth || 1
        let height = window.innerHeight || 1

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75))
        renderer.setSize(width, height)
        renderer.setClearColor(0x000000, 0)
        container.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 100)
        camera.position.z = 16

        const geometry = new THREE.BufferGeometry()
        const positions = new Float32Array(particleCount * 3)
        const colors = new Float32Array(particleCount * 3)
        const palette = PARTICLE_COLORS.map((hex) => new THREE.Color(hex))

        for (let i = 0; i < particleCount; i++) {
            const idx = i * 3
            positions[idx] = (Math.random() - 0.5) * 38
            positions[idx + 1] = (Math.random() - 0.5) * 26
            positions[idx + 2] = (Math.random() - 0.5) * 22

            const color = palette[i % palette.length]
            colors[idx] = color.r
            colors[idx + 1] = color.g
            colors[idx + 2] = color.b
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

        const particleTexture = createRadialTexture(32, 'rgba(224, 242, 254, 1)', 'rgba(56, 189, 248, 0.55)')

        const particleMaterial = new THREE.PointsMaterial({
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            map: particleTexture ?? undefined,
            opacity: getIsLightTheme() ? 0.38 : 0.62,
            size: isMobile ? 0.32 : 0.26,
            sizeAttenuation: true,
            transparent: true,
            vertexColors: true
        })

        const points = new THREE.Points(geometry, particleMaterial)
        scene.add(points)

        const auraTexture = createRadialTexture(128, 'rgba(56, 189, 248, 0.72)', 'rgba(29, 78, 216, 0.24)')

        const auraMaterial = new THREE.SpriteMaterial({
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            map: auraTexture ?? undefined,
            opacity: getIsLightTheme() ? 0.16 : 0.26,
            transparent: true
        })

        const auraSprite = new THREE.Sprite(auraMaterial)
        auraSprite.scale.set(isMobile ? 9 : 13, isMobile ? 9 : 13, 1)
        auraSprite.position.set(0, 0, -2)
        scene.add(auraSprite)

        const pointerTarget = new THREE.Vector2(0, 0)
        const auraTarget = new THREE.Vector3(0, 0, -2)
        let animationFrameId: number | null = null
        let isDisposed = false

        const mediaQuery =
            typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
        let reducedMotion = mediaQuery?.matches ?? false

        const applyThemeOpacity = (): void => {
            const isLight = getIsLightTheme()
            particleMaterial.opacity = isLight ? 0.38 : 0.62
            auraMaterial.opacity = isLight ? 0.16 : 0.26
        }

        const renderFrame = (): void => {
            if (!renderer || isDisposed) {
                return
            }

            renderer.render(scene, camera)
        }

        const stopLoop = (): void => {
            if (animationFrameId != null) {
                cancelAnimationFrame(animationFrameId)
                animationFrameId = null
            }
        }

        const animate = (): void => {
            if (isDisposed || reducedMotion || document.hidden) {
                animationFrameId = null
                return
            }

            points.rotation.y += 0.00055
            points.rotation.x += 0.00018

            auraSprite.position.lerp(auraTarget, 0.055)
            camera.position.x += (pointerTarget.x * 1.15 - camera.position.x) * 0.035
            camera.position.y += (pointerTarget.y * 0.85 - camera.position.y) * 0.035
            camera.lookAt(0, 0, 0)

            renderFrame()
            animationFrameId = requestAnimationFrame(animate)
        }

        const startLoop = (): void => {
            if (isDisposed || reducedMotion || document.hidden || animationFrameId != null) {
                return
            }

            animationFrameId = requestAnimationFrame(animate)
        }

        const handlePointerMove = (event: PointerEvent): void => {
            const normalizedX = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
            const normalizedY = -(event.clientY / Math.max(window.innerHeight, 1)) * 2 + 1
            pointerTarget.set(normalizedX, normalizedY)
            auraTarget.set(normalizedX * 11, normalizedY * 7, -2)
        }

        const handleResize = (): void => {
            if (!renderer || isDisposed) {
                return
            }

            width = window.innerWidth || 1
            height = window.innerHeight || 1
            camera.aspect = width / height
            camera.updateProjectionMatrix()
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width <= 768 ? 1.25 : 1.75))
            renderer.setSize(width, height)

            if (reducedMotion || document.hidden) {
                renderFrame()
            }
        }

        const handleVisibilityChange = (): void => {
            if (document.hidden) {
                stopLoop()
            } else if (!reducedMotion) {
                startLoop()
            }
        }

        const handleReducedMotionChange = (event: MediaQueryListEvent): void => {
            reducedMotion = event.matches

            if (reducedMotion) {
                stopLoop()
                renderFrame()
            } else {
                startLoop()
            }
        }

        const themeObserver = new MutationObserver(() => {
            applyThemeOpacity()

            if (reducedMotion || document.hidden) {
                renderFrame()
            }
        })

        themeObserver.observe(document.documentElement, {
            attributeFilter: ['data-theme'],
            attributes: true
        })

        window.addEventListener('pointermove', handlePointerMove, { passive: true })
        window.addEventListener('resize', handleResize, { passive: true })
        document.addEventListener('visibilitychange', handleVisibilityChange)
        mediaQuery?.addEventListener?.('change', handleReducedMotionChange)

        renderFrame()

        if (!reducedMotion && !document.hidden) {
            startLoop()
        }

        return () => {
            isDisposed = true
            stopLoop()
            themeObserver.disconnect()
            window.removeEventListener('pointermove', handlePointerMove)
            window.removeEventListener('resize', handleResize)
            document.removeEventListener('visibilitychange', handleVisibilityChange)
            mediaQuery?.removeEventListener?.('change', handleReducedMotionChange)

            geometry.dispose()
            particleMaterial.dispose()
            auraMaterial.dispose()
            particleTexture?.dispose()
            auraTexture?.dispose()

            if (renderer) {
                renderer.dispose()
                renderer.forceContextLoss?.()

                if (renderer.domElement.parentNode === container) {
                    container.removeChild(renderer.domElement)
                }
            }
        }
    }, [])

    return (
        <div
            ref={containerRef}
            className={className}
            data-testid={'three-background'}
            aria-hidden={'true'}
            style={{
                inset: 0,
                overflow: 'hidden',
                pointerEvents: 'none',
                position: 'fixed',
                zIndex: 0
            }}
        />
    )
}

export default ThreeBackground
