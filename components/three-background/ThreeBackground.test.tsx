import React from 'react'

import { fireEvent, render, screen } from '@testing-library/react'

import { ThreeBackground } from './ThreeBackground'

const mockRendererDispose = jest.fn()
const mockForceContextLoss = jest.fn()
const mockSetPixelRatio = jest.fn()
const mockSetSize = jest.fn()
const mockSetClearColor = jest.fn()
const mockRender = jest.fn()
const mockGeometryDispose = jest.fn()
const mockPointsMaterialDispose = jest.fn()
const mockSpriteMaterialDispose = jest.fn()
const mockTextureDispose = jest.fn()
const mockWebGLRenderer = jest.fn()

jest.mock('three', () => ({
    AdditiveBlending: 2,
    BufferAttribute: jest.fn().mockImplementation((array: Float32Array, itemSize: number) => ({ array, itemSize })),
    BufferGeometry: jest.fn().mockImplementation(() => ({
        dispose: mockGeometryDispose,
        setAttribute: jest.fn()
    })),
    CanvasTexture: jest.fn().mockImplementation(() => ({
        dispose: mockTextureDispose,
        needsUpdate: false
    })),
    Color: jest.fn().mockImplementation((hex: string) => ({ b: 0.9, g: 0.5, hex, r: 0.2 })),
    PerspectiveCamera: jest.fn().mockImplementation(() => ({
        aspect: 1,
        lookAt: jest.fn(),
        position: { x: 0, y: 0, z: 0 },
        updateProjectionMatrix: jest.fn()
    })),
    Points: jest.fn().mockImplementation(() => ({
        rotation: { x: 0, y: 0 }
    })),
    PointsMaterial: jest.fn().mockImplementation(() => ({
        dispose: mockPointsMaterialDispose,
        opacity: 0.82
    })),
    Scene: jest.fn().mockImplementation(() => ({
        add: jest.fn()
    })),
    Sprite: jest.fn().mockImplementation(() => ({
        position: { lerp: jest.fn(), set: jest.fn(), x: 0, y: 0, z: 0 },
        scale: { set: jest.fn() }
    })),
    SpriteMaterial: jest.fn().mockImplementation(() => ({
        dispose: mockSpriteMaterialDispose,
        opacity: 0.38
    })),
    Vector2: jest.fn().mockImplementation((x = 0, y = 0) => ({
        set: jest.fn(),
        x,
        y
    })),
    Vector3: jest.fn().mockImplementation((x = 0, y = 0, z = 0) => ({
        set: jest.fn(),
        x,
        y,
        z
    })),
    WebGLRenderer: jest.fn().mockImplementation((...args: unknown[]) => mockWebGLRenderer(...args))
}))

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

describe('ThreeBackground', () => {
    let originalMatchMedia: typeof window.matchMedia
    let rafSpy: jest.SpyInstance
    let cancelRafSpy: jest.SpyInstance

    beforeEach(() => {
        jest.clearAllMocks()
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

        jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            addColorStop: jest.fn(),
            createRadialGradient: jest.fn().mockReturnValue({ addColorStop: jest.fn() }),
            fillRect: jest.fn(),
            fillStyle: ''
        } as unknown as CanvasRenderingContext2D)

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

    it('mounts with data-testid and aria-hidden and initializes WebGL resources', () => {
        render(<ThreeBackground />)

        const container = screen.getByTestId('three-background')
        expect(container).toBeInTheDocument()
        expect(container).toHaveAttribute('aria-hidden', 'true')
        expect(mockWebGLRenderer).toHaveBeenCalledTimes(1)
        expect(mockSetPixelRatio).toHaveBeenCalled()
        expect(mockSetSize).toHaveBeenCalled()
        expect(mockSetClearColor).toHaveBeenCalledWith(0x000000, 0)
        expect(mockRender).toHaveBeenCalledTimes(1)
        expect(rafSpy).toHaveBeenCalled()
    })

    it('reacts to pointermove and resize events', () => {
        render(<ThreeBackground />)

        fireEvent.pointerMove(window, { clientX: 250, clientY: 180 })
        mockSetSize.mockClear()
        fireEvent(window, new Event('resize'))

        expect(mockSetSize).toHaveBeenCalledTimes(1)
    })

    it('respects prefers-reduced-motion by rendering a static frame without starting rAF loop', () => {
        Object.defineProperty(window, 'matchMedia', {
            configurable: true,
            value: createMatchMediaMock(true),
            writable: true
        })

        render(<ThreeBackground />)

        expect(mockRender).toHaveBeenCalledTimes(1)
        expect(rafSpy).not.toHaveBeenCalled()
    })

    it('disposes WebGL resources and cancels rAF on unmount', () => {
        const { unmount } = render(<ThreeBackground />)

        unmount()

        expect(cancelRafSpy).toHaveBeenCalled()
        expect(mockGeometryDispose).toHaveBeenCalledTimes(1)
        expect(mockPointsMaterialDispose).toHaveBeenCalledTimes(1)
        expect(mockSpriteMaterialDispose).toHaveBeenCalledTimes(1)
        expect(mockTextureDispose).toHaveBeenCalled()
        expect(mockRendererDispose).toHaveBeenCalledTimes(1)
        expect(mockForceContextLoss).toHaveBeenCalledTimes(1)
    })

    it('gracefully handles WebGLRenderer throwing during initialization', () => {
        mockWebGLRenderer.mockImplementationOnce(() => {
            throw new Error('WebGL unavailable')
        })

        render(<ThreeBackground />)

        const container = screen.getByTestId('three-background')
        expect(container).toBeInTheDocument()
        expect(container).toHaveAttribute('aria-hidden', 'true')
        expect(rafSpy).not.toHaveBeenCalled()
    })
})
