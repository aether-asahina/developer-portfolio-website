import React from 'react'

import '@testing-library/jest-dom'
import '@testing-library/jest-dom/jest-globals'

jest.mock('next/image', () => ({
    __esModule: true,
    default: jest.fn(({ src, alt }) => (
        // eslint-disable-next-line next/no-img-element
        <img
            src={src}
            alt={alt}
            data-testid='project-image'
        />
    ))
}))

jest.mock('next/link', () => ({
    __esModule: true,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    default: ({ href, children, ...props }: any) => (
        <a
            href={href}
            {...props}
        >
            {children}
        </a>
    )
}))

if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: jest.fn().mockImplementation((query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: jest.fn(),
            removeListener: jest.fn(),
            addEventListener: jest.fn(),
            removeEventListener: jest.fn(),
            dispatchEvent: jest.fn()
        }))
    })
}

if (typeof global.ResizeObserver === 'undefined') {
    class MockResizeObserver {
        public observe = jest.fn()
        public unobserve = jest.fn()
        public disconnect = jest.fn()
    }

    global.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver
}
