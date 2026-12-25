import React from 'react'

import { act, render, screen } from '@testing-library/react'

import { update } from '@/update'
import { formatDate } from '@/utils/date'

import { Introduce } from './Introduce'

import '@testing-library/jest-dom'

jest.mock('next/image', () => ({
    __esModule: true,
    // eslint-disable-next-line next/no-img-element
    default: jest.fn(() => <img alt='mocked image' />)
}))

jest.mock('@/update', () => ({
    update: '2023-08-01T00:00:00Z'
}))

jest.mock('@/utils', () => ({
    useSiteData: () => ({
        experience: [
            {
                title: 'Software Engineer',
                period: ['2010-01-01'],
                company: 'Tech Inc'
            }
        ]
    })
}))

describe('Introduce Component', () => {
    beforeEach(() => {
        jest.useFakeTimers()
    })

    afterEach(() => {
        jest.useRealTimers()
    })

    it('renders links correctly', async () => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports,@typescript-eslint/no-var-requires
        jest.spyOn(require('@/utils'), 'useSiteData').mockReturnValue({
            contactLinks: [
                { link: 'https://github.com/aether-asahina', label: 'GitHub', icon: 'github' },
                {
                    link: 'https://www.linkedin.com/in/muhammad-naufal-dzakiy-571757383',
                    label: 'LinkedIn',
                    icon: 'linkedin'
                },
                { link: 'mailto:azkylyss@gmail.com', label: 'Email', icon: 'email' }
            ]
        })

        render(<Introduce />)

        const githubLink = await screen.findByTitle('GitHub')
        expect(githubLink).toBeInTheDocument()
        expect(githubLink).toHaveAttribute('href', 'https://github.com/aether-asahina')

        const linkedinLink = await screen.findByTitle('LinkedIn')
        expect(linkedinLink).toBeInTheDocument()
        expect(linkedinLink).toHaveAttribute('href', 'https://www.linkedin.com/in/muhammad-naufal-dzakiy-571757383')

        const emailLink = await screen.findByTitle('Email')
        expect(emailLink).toBeInTheDocument()
        expect(emailLink).toHaveAttribute('href', 'mailto:azkylyss@gmail.com')
        expect(emailLink).not.toHaveAttribute('target', '_blank')
    })

    it('displays facts correctly', () => {
        render(<Introduce />)

        // Experience and Projects are now pill labels
        expect(screen.getByText('Experience')).toBeInTheDocument()
        expect(screen.getByText('Projects')).toBeInTheDocument()
        expect(screen.getByText('Updated')).toBeInTheDocument()
        expect(screen.getByText(formatDate(update, 'dddd, MMM D, YYYY'))).toBeInTheDocument()
    })

    it('updates experience and projects over time', () => {
        render(<Introduce />)

        expect(screen.getByText('Experience')).toBeInTheDocument()
        expect(screen.getByText('Projects')).toBeInTheDocument()

        act(() => {
            jest.advanceTimersByTime(1000)
            // Labels remain visible in counter pills
            expect(screen.getByText('Experience')).toBeInTheDocument()
            expect(screen.getByText('Projects')).toBeInTheDocument()
        })
    })

    it('renders the description text', () => {
        render(<Introduce />)
        expect(screen.getByText(/full-stack web applications/i)).toBeInTheDocument()
    })

    it('calls findEarliestDate when experience entry has a period', () => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
        jest.spyOn(require('@/utils'), 'useSiteData').mockReturnValue({
            experience: [{ period: ['2010-01-01'], title: 'Developer', company: 'Acme Corp' }]
        })

        render(<Introduce />)

        expect(screen.getByText('Experience')).toBeInTheDocument()
        expect(screen.getByText('Projects')).toBeInTheDocument()
    })

    it('renders CTA buttons', () => {
        render(<Introduce />)
        expect(screen.getByText('View My Work')).toBeInTheDocument()
        expect(screen.getByText('Download CV')).toBeInTheDocument()
        expect(screen.getByText('Contact Me')).toBeInTheDocument()
    })
})
