import React from 'react'

import { render, screen } from '@testing-library/react'

import { Contact } from './Contact'

jest.mock('@/utils', () => ({
    useSiteData: () => ({
        biography: { availableForWork: true },
        contactLinks: [
            { icon: 'github', label: 'GitHub', link: 'https://github.com/aether-asahina' },
            { icon: 'instagram', label: 'Instagram', link: 'https://www.instagram.com/lynnz_28' },
            { icon: 'email', label: 'Email', link: 'mailto:azkylyss@gmail.com' }
        ]
    })
}))

describe('Contact', () => {
    it('renders section title', () => {
        render(<Contact />)
        expect(screen.getByText('Get In Touch')).toBeInTheDocument()
    })

    it('renders available for work badge when true', () => {
        render(<Contact />)
        expect(screen.getByText('Open to new opportunities')).toBeInTheDocument()
    })

    it('renders all social links', () => {
        render(<Contact />)
        expect(screen.getByText('GitHub')).toBeInTheDocument()
        expect(screen.getByText('Instagram')).toBeInTheDocument()
        expect(screen.getByText('Email')).toBeInTheDocument()
    })

    it('renders social links with correct hrefs', () => {
        render(<Contact />)
        expect(screen.getByTitle('GitHub')).toHaveAttribute('href', 'https://github.com/aether-asahina')
        expect(screen.getByTitle('Instagram')).toHaveAttribute('href', 'https://www.instagram.com/lynnz_28')
        const emailLink = screen.getByTitle('Email')
        expect(emailLink).toHaveAttribute('href', 'mailto:azkylyss@gmail.com')
        expect(emailLink).not.toHaveAttribute('target', '_blank')
    })
})
