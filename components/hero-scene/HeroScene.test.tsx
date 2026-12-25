import React from 'react'

import { fireEvent, render, screen } from '@testing-library/react'

import { HeroScene } from './HeroScene'

const mockRendererDispose = jest.fn()
const mockForceContextLoss = jest.fn()
const mockSetPixelRatio = jest.fn()
const mockSetSize = jest.fn()
const mockSetClearColor = jest.fn()
const mockRender = jest.fn()
const mockGeometryDispose = jest.fn()
const mockMaterialDispose = jest.fn()
const mockWebGLRenderer = jest.fn()

const sceneChildren: unknown[] = []

jest.mock('three', () => {
    class ThreeBufferGeometry {
        public dispose = mockGeometryDispose
    }

    class ThreeMaterial {
        public dispose = mockMaterialDispose
    }

    const createObj = (geometry?: ThreeBufferGeometry, material?: ThreeMaterial) => ({
        add: jest.fn(),
        geometry,
        material,
        position: { set: jest.fn(), x: 0, y: 0, z: 0 },
        rotation: { set: jest.fn(), x: 0, y: 0, z: 0 }
    })

    return {
        AmbientLight: jest.fn().mockImplementation(() => createObj()),
        BufferGeometry: ThreeBufferGeometry,
        DirectionalLight: jest.fn().mockImplementation(() => createObj()),
        EdgesGeometry: jest.fn().mockImplementation(() => new ThreeBufferGeometry()),
        Group: jest.fn().mockImplementation(() => {
            const group = createObj()
            group.add = jest.fn((child: ReturnType<typeof createObj>) => {
                sceneChildren.push(child)
            })
            return group
        }),
        IcosahedronGeometry: jest.fn().mockImplementation(() => new ThreeBufferGeometry()),
        LineBasicMaterial: jest.fn().mockImplementation(() => new ThreeMaterial()),
        LineSegments: jest
            .fn()
            .mockImplementation((geo: ThreeBufferGeometry, mat: ThreeMaterial) => createObj(geo, mat)),
        Material: ThreeMaterial,
        Mesh: jest.fn().mockImplementation((geo: ThreeBufferGeometry, mat: ThreeMaterial) => createObj(geo, mat)),
        MeshBasicMaterial: jest.fn().mockImplementation(() => new ThreeMaterial()),
        MeshStandardMaterial: jest.fn().mockImplementation(() => new ThreeMaterial()),
        PerspectiveCamera: jest.fn().mockImplementation(() => ({
            aspect: 1,
            position: { set: jest.fn(), x: 0, y: 0, z: 0 },
            updateProjectionMatrix: jest.fn()
        })),
        PointLight: jest.fn().mockImplementation(() => createObj()),
        Scene: jest.fn().mockImplementation(() => ({
            add: jest.fn((child: ReturnType<typeof createObj>) => {
                sceneChildren.push(child)
            }),
            traverse: jest.fn((cb: (obj: ReturnType<typeof createObj>) => void) => {
                sceneChildren.forEach((child) => {
                    cb(child as ReturnType<typeof createObj>)
                })
            })
        })),
        SphereGeometry: jest.fn().mockImplementation(() => new ThreeBufferGeometry()),
        TorusGeometry: jest.fn().mockImplementation(() => new ThreeBufferGeometry()),
        WebGLRenderer: jest.fn().mockImplementation((...args: unknown[]) => mockWebGLRenderer(...args))
    }
})

const createMatchMediaMock = (reducedMotion: boolean) =>
    jest.fn().mockImplementation((query: string) => ({
        addEventListener: jest.fn(),
        addListener: jest.fn(),
        dispatchEvent: jest.fn(),
        matches: query === '(prefers-reduced-motion: reduce)' ? reducedMotion : false,
        media: query,
        onchange: null,
        removeEventListener: jest.fn(),
        removeListener: jest.fn()
    }))

describe('HeroScene', () => {
    let originalMatchMedia: typeof window.matchMedia
    let rafSpy: jest.SpyInstance
    let cancelRafSpy: jest.SpyInstance

    beforeEach(() => {
        jest.clearAllMocks()
        sceneChildren.length = 0
        originalMatchMedia = window.matchMedia

        mockWebGLRenderer.mockImplementation(() => ({
            dispose: mockRendererDispose,
            domElement: document.createElement('canvas'),
            forceContextLoss: mockForceContextLoss,
            render: mockRender,
            setClearColor: mockSetClearColor,
            setPixelRatio: mockSetPixelRatio,
            setSize: mockSetSize
        }))

        Object.defineProperty(window, 'matchMedia', {
            configurable: true,
            value: createMatchMediaMock(false),
            writable: true
        })

        let rafCounter = 1
        rafSpy = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(() => rafCounter++)
        cancelRafSpy = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
    })

    afterEach(() => {
        Object.defineProperty(window, 'matchMedia', {
            configurable: true,
            value: originalMatchMedia,
            writable: true
        })
        jest.restoreAllMocks()
    })

    it('mounts with hero-3d-scene testid, role img, and accessible pause button without aria-pressed', () => {
        render(<HeroScene />)

        const stage = screen.getByTestId('hero-3d-scene')
        expect(stage).toBeInTheDocument()
        expect(stage).toHaveAttribute('role', 'img')

        const toggleButton = screen.getByRole('button', { name: 'Pause 3D animation' })
        expect(toggleButton).toBeInTheDocument()
        expect(toggleButton).not.toHaveAttribute('aria-pressed')
        expect(mockWebGLRenderer).toHaveBeenCalledTimes(1)
        expect(mockRender).toHaveBeenCalledTimes(1)
        expect(rafSpy).toHaveBeenCalled()
    })

    it('toggles button label between Pause 3D animation and Play 3D animation on click', () => {
        render(<HeroScene />)

        const pauseButton = screen.getByRole('button', { name: 'Pause 3D animation' })
        fireEvent.click(pauseButton)

        const playButton = screen.getByRole('button', { name: 'Play 3D animation' })
        expect(playButton).toBeInTheDocument()
        expect(playButton).not.toHaveAttribute('aria-pressed')

        fireEvent.click(playButton)
        expect(screen.getByRole('button', { name: 'Pause 3D animation' })).toBeInTheDocument()
    })

    it('defaults to paused state under prefers-reduced-motion: reduce', () => {
        Object.defineProperty(window, 'matchMedia', {
            configurable: true,
            value: createMatchMediaMock(true),
            writable: true
        })

        render(<HeroScene />)

        expect(screen.getByRole('button', { name: 'Play 3D animation' })).toBeInTheDocument()
    })

    it('reacts to pointermove events without throwing', () => {
        render(<HeroScene />)

        expect(() => {
            fireEvent.pointerMove(window, { clientX: 120, clientY: 90 })
        }).not.toThrow()
    })

    it('disposes scene resources, renderer, and cancels rAF on unmount', () => {
        const { unmount } = render(<HeroScene />)

        unmount()

        expect(cancelRafSpy).toHaveBeenCalled()
        expect(mockGeometryDispose).toHaveBeenCalled()
        expect(mockMaterialDispose).toHaveBeenCalled()
        expect(mockRendererDispose).toHaveBeenCalledTimes(1)
        expect(mockForceContextLoss).toHaveBeenCalledTimes(1)
    })

    it('renders fallback SVG cleanly when WebGLRenderer throws', () => {
        mockWebGLRenderer.mockImplementationOnce(() => {
            throw new Error('WebGL unavailable')
        })

        render(<HeroScene />)

        const stage = screen.getByTestId('hero-3d-scene')
        expect(stage).toBeInTheDocument()
        expect(stage.querySelector('svg polygon')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Pause 3D animation' })).toBeInTheDocument()
    })
})
